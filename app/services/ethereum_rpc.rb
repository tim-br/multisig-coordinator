class EthereumRpc
  include HTTParty
  base_uri ENV.fetch('SEPOLIA_RPC_URL', 'https://eth-sepolia.public.blastapi.io')

  def self.call(method, params = [])
    response = post('/', {
      headers: { 'Content-Type' => 'application/json' },
      body: {
        jsonrpc: '2.0',
        method: method,
        params: params,
        id: 1
      }.to_json
    })

    if response['error']
      raise "RPC Error: #{response['error']['message']}"
    end

    response['result']
  end

  def self.eth_call(to:, data:, block: 'latest')
    call('eth_call', [{ to: to, data: data }, block])
  end

  def self.get_code(address)
    call('eth_getCode', [address, 'latest'])
  end

  def self.get_transaction_receipt(tx_hash)
    call('eth_getTransactionReceipt', [tx_hash])
  end
end
