class GnosisSafeService
  SAFE_V1_3_0_ADDRESS = '0xd9Db270c1B5E3Bd161E8c8503c55cEABeE709552' # Sepolia

  # ABI function signatures (first 4 bytes of keccak256 hash)
  GET_OWNERS_SIG = '0xa0e67e2b'         # getOwners()
  GET_THRESHOLD_SIG = '0xe75235b8'       # getThreshold()
  GET_NONCE_SIG = '0xaffed0e0'           # nonce()
  VERSION_SIG = '0x54fd4d50'             # VERSION()

  def initialize(safe_address)
    @safe_address = safe_address.downcase
  end

  def fetch_safe_info
    verify_contract_exists!

    {
      owners: fetch_owners,
      threshold: fetch_threshold,
      nonce: fetch_nonce
    }
  end

  def fetch_owners
    result = EthereumRpc.eth_call(to: @safe_address, data: GET_OWNERS_SIG)
    decode_address_array(result)
  end

  def fetch_threshold
    result = EthereumRpc.eth_call(to: @safe_address, data: GET_THRESHOLD_SIG)
    hex_to_int(result)
  end

  def fetch_nonce
    result = EthereumRpc.eth_call(to: @safe_address, data: GET_NONCE_SIG)
    hex_to_int(result)
  end

  def verify_contract_exists!
    code = EthereumRpc.get_code(@safe_address)
    raise "No contract found at address #{@safe_address}" if code == '0x' || code.nil?
  end

  private

  def decode_address_array(hex_data)
    # Remove 0x prefix
    data = hex_data[2..]

    # Skip first 32 bytes (offset to array data)
    # Next 32 bytes is array length
    length = data[64..127].to_i(16)

    addresses = []
    length.times do |i|
      # Each address is 32 bytes (20 bytes address padded with 12 bytes of zeros)
      offset = 128 + (i * 64)
      address_hex = data[offset + 24..offset + 63] # Skip 24 chars (12 bytes) of padding
      addresses << "0x#{address_hex}"
    end

    addresses
  end

  def hex_to_int(hex_string)
    hex_string.to_i(16)
  end
end
