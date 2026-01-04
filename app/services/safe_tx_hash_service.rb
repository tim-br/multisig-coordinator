require 'digest/keccak'

class SafeTxHashService
  CHAIN_ID = ENV.fetch('CHAIN_ID', '11155111').to_i

  # EIP-712 domain separator type hash
  DOMAIN_SEPARATOR_TYPEHASH = Digest::Keccak.hexdigest(
    'EIP712Domain(uint256 chainId,address verifyingContract)', 256
  )

  # Safe transaction type hash for v1.3.0
  SAFE_TX_TYPEHASH = Digest::Keccak.hexdigest(
    'SafeTx(address to,uint256 value,bytes data,uint8 operation,uint256 safeTxGas,uint256 baseGas,uint256 gasPrice,address gasToken,address refundReceiver,uint256 nonce)', 256
  )

  def initialize(safe_address:, to:, value:, data: '0x', operation: 0, nonce:)
    @safe_address = safe_address.downcase
    @to = to.downcase
    @value = value.to_i
    @data = data
    @operation = operation
    @nonce = nonce
    @safe_tx_gas = 0
    @base_gas = 0
    @gas_price = 0
    @gas_token = '0x0000000000000000000000000000000000000000'
    @refund_receiver = '0x0000000000000000000000000000000000000000'
  end

  def generate_hash
    domain_separator = encode_domain_separator
    safe_tx_hash = encode_safe_tx_data

    # EIP-712 encoding: keccak256("\x19\x01" + domainSeparator + safeTxHash)
    message = "\x19\x01" + [domain_separator].pack('H*') + [safe_tx_hash].pack('H*')
    "0x#{Digest::Keccak.hexdigest(message, 256)}"
  end

  def eip712_data
    {
      types: {
        EIP712Domain: [
          { name: 'chainId', type: 'uint256' },
          { name: 'verifyingContract', type: 'address' }
        ],
        SafeTx: [
          { name: 'to', type: 'address' },
          { name: 'value', type: 'uint256' },
          { name: 'data', type: 'bytes' },
          { name: 'operation', type: 'uint8' },
          { name: 'safeTxGas', type: 'uint256' },
          { name: 'baseGas', type: 'uint256' },
          { name: 'gasPrice', type: 'uint256' },
          { name: 'gasToken', type: 'address' },
          { name: 'refundReceiver', type: 'address' },
          { name: 'nonce', type: 'uint256' }
        ]
      },
      domain: {
        chainId: CHAIN_ID,
        verifyingContract: @safe_address
      },
      primaryType: 'SafeTx',
      message: {
        to: @to,
        value: @value.to_s,
        data: @data,
        operation: @operation,
        safeTxGas: @safe_tx_gas.to_s,
        baseGas: @base_gas.to_s,
        gasPrice: @gas_price.to_s,
        gasToken: @gas_token,
        refundReceiver: @refund_receiver,
        nonce: @nonce
      }
    }
  end

  private

  def encode_domain_separator
    # keccak256(abi.encode(DOMAIN_SEPARATOR_TYPEHASH, chainId, verifyingContract))
    encoded = DOMAIN_SEPARATOR_TYPEHASH +
               uint256_to_hex(CHAIN_ID) +
               address_to_hex(@safe_address)

    Digest::Keccak.hexdigest([encoded].pack('H*'), 256)
  end

  def encode_safe_tx_data
    # keccak256(abi.encode(SAFE_TX_TYPEHASH, to, value, keccak256(data), operation, ...))
    data_hash = Digest::Keccak.hexdigest([@data.delete_prefix('0x')].pack('H*'), 256)

    encoded = SAFE_TX_TYPEHASH +
              address_to_hex(@to) +
              uint256_to_hex(@value) +
              data_hash +
              uint256_to_hex(@operation) +
              uint256_to_hex(@safe_tx_gas) +
              uint256_to_hex(@base_gas) +
              uint256_to_hex(@gas_price) +
              address_to_hex(@gas_token) +
              address_to_hex(@refund_receiver) +
              uint256_to_hex(@nonce)

    Digest::Keccak.hexdigest([encoded].pack('H*'), 256)
  end

  def uint256_to_hex(value)
    value.to_i.to_s(16).rjust(64, '0')
  end

  def address_to_hex(address)
    address.delete_prefix('0x').downcase.rjust(64, '0')
  end
end
