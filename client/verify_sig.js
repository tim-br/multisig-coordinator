const { keccak256, toUtf8Bytes, AbiCoder, getBytes, recoverAddress } = require('ethers');

// Domain separator type hash
const DOMAIN_SEPARATOR_TYPEHASH = keccak256(toUtf8Bytes('EIP712Domain(uint256 chainId,address verifyingContract)'));

// Safe tx type hash
const SAFE_TX_TYPEHASH = keccak256(toUtf8Bytes('SafeTx(address to,uint256 value,bytes data,uint8 operation,uint256 safeTxGas,uint256 baseGas,uint256 gasPrice,address gasToken,address refundReceiver,uint256 nonce)'));

console.log('DOMAIN_SEPARATOR_TYPEHASH:', DOMAIN_SEPARATOR_TYPEHASH);
console.log('SAFE_TX_TYPEHASH:', SAFE_TX_TYPEHASH);

// Transaction details from the user
const to = '0x9741712dafdcda93e4f355e32d27bef897d1c5a3';
const value = '1000000000000000';
const data = '0x';
const operation = 0;
const nonce = 0;
const safeAddress = '0xb067508394f983916a472628b732964410313518';
const chainId = 11155111;

// Encode domain separator
const abiCoder = AbiCoder.defaultAbiCoder();
const domainSeparator = keccak256(
  abiCoder.encode(
    ['bytes32', 'uint256', 'address'],
    [DOMAIN_SEPARATOR_TYPEHASH, chainId, safeAddress]
  )
);

console.log('Domain Separator:', domainSeparator);

// Encode safe tx data
const dataHash = keccak256(data);
const safeTxData = keccak256(
  abiCoder.encode(
    ['bytes32', 'address', 'uint256', 'bytes32', 'uint8', 'uint256', 'uint256', 'uint256', 'address', 'address', 'uint256'],
    [SAFE_TX_TYPEHASH, to, value, dataHash, operation, 0, 0, 0, '0x0000000000000000000000000000000000000000', '0x0000000000000000000000000000000000000000', nonce]
  )
);

console.log('Safe TX Data Hash:', safeTxData);

// Final hash
const finalHash = keccak256(
  '0x1901' + domainSeparator.slice(2) + safeTxData.slice(2)
);

console.log('Final Hash (should match safe_tx_hash):', finalHash);

// Try to recover signer from signature
const sig1 = '0x2e03f5492a4a630b9ab6230770ecf3eb4f52b4dc90ca666e59a5c850567f3ead4e32729e6c2c3be8ef25859f22ed473a80ab8ef59d9d8501101d7812ab1cf8141c';
const sig2 = '0xbd540195b593c292bbdc24b2cb3ca13ef8227fd67157f07780e2a4dfc08e23996ca1d634d9f248dbdf7729da1a3e6a1012796e7f9c724daec0406ab9d7b91e0b1c';

try {
  const signer1 = recoverAddress(getBytes(finalHash), sig1);
  console.log('Recovered signer 1:', signer1);
  console.log('Expected: 0x8f4141a087b7377a4bae0451855e06c365de645b');
} catch (e) {
  console.log('Failed to recover signer 1:', e.message);
}

try {
  const signer2 = recoverAddress(getBytes(finalHash), sig2);
  console.log('Recovered signer 2:', signer2);
  console.log('Expected: 0xf733ca577234e78d36033f51249a8908ad41ae89');
} catch (e) {
  console.log('Failed to recover signer 2:', e.message);
}
