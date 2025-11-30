import { createWalletClient, createPublicClient, http, parseEther } from 'viem';
import { sepolia } from 'viem/chains';
import { privateKeyToAccount } from 'viem/accounts';
import * as fs from 'fs';
import * as path from 'path';
import solc from 'solc';

async function main() {
  let privateKey = process.env.DEPLOYER_PRIVATE_KEY;
  
  if (!privateKey) {
    console.error('Error: DEPLOYER_PRIVATE_KEY environment variable not set');
    process.exit(1);
  }

  // Add 0x prefix if missing
  if (!privateKey.startsWith('0x')) {
    privateKey = `0x${privateKey}`;
  }

  console.log('📝 Compiling contract...');
  
  const contractPath = path.join(process.cwd(), 'contracts', 'CipherPaySimplified.sol');
  const source = fs.readFileSync(contractPath, 'utf8');

  const input = {
    language: 'Solidity',
    sources: {
      'CipherPay.sol': {
        content: source,
      },
    },
    settings: {
      outputSelection: {
        '*': {
          '*': ['abi', 'evm.bytecode'],
        },
      },
      optimizer: {
        enabled: true,
        runs: 200,
      },
    },
  };

  const output = JSON.parse(solc.compile(JSON.stringify(input)));

  if (output.errors) {
    const errors = output.errors.filter((e: any) => e.severity === 'error');
    if (errors.length > 0) {
      console.error('Compilation errors:');
      errors.forEach((err: any) => console.error(err.formattedMessage));
      process.exit(1);
    }
  }

  const contract = output.contracts['CipherPay.sol']['CipherPay'];
  const abi = contract.abi;
  const bytecode = `0x${contract.evm.bytecode.object}`;

  console.log('✅ Contract compiled successfully');
  console.log('📦 Deploying to Sepolia...');

  const account = privateKeyToAccount(privateKey as `0x${string}`);
  
  // Use Ethereum Foundation's public RPC endpoint for Sepolia
  const rpcUrl = 'https://ethereum-sepolia-rpc.publicnode.com';
  
  const publicClient = createPublicClient({
    chain: sepolia,
    transport: http(rpcUrl),
  }) as any;

  const walletClient = createWalletClient({
    account,
    chain: sepolia,
    transport: http(rpcUrl),
  }) as any;

  console.log(`   Deployer address: ${account.address}`);
  
  const balance = await publicClient.getBalance({ address: account.address });
  console.log(`   Balance: ${Number(balance) / 1e18} ETH`);

  if (balance === 0n) {
    console.error('\n❌ Error: Deployer account has no ETH. Please fund it with Sepolia testnet ETH.');
    console.error('   Get testnet ETH from: https://www.alchemy.com/faucets/ethereum-sepolia');
    process.exit(1);
  }

  const hash = await walletClient.deployContract({
    abi,
    bytecode: bytecode as `0x${string}`,
    args: [],
  });

  console.log(`   Transaction hash: ${hash}`);
  console.log('   Waiting for confirmation...');

  const receipt = await publicClient.waitForTransactionReceipt({ hash });
  
  if (!receipt.contractAddress) {
    console.error('❌ Contract deployment failed');
    process.exit(1);
  }

  console.log('\n🎉 Contract deployed successfully!');
  console.log(`   Contract address: ${receipt.contractAddress}`);
  console.log(`   Block number: ${receipt.blockNumber}`);
  console.log(`   Gas used: ${receipt.gasUsed}`);
  
  console.log('\n📋 Next steps:');
  console.log('   1. Add this to your Replit Secrets:');
  console.log(`      VITE_CIPHER_PAY_ADDRESS=${receipt.contractAddress}`);
  console.log('   2. Restart the application to use the deployed contract');
  
  const deploymentInfo = {
    contractAddress: receipt.contractAddress,
    transactionHash: hash,
    blockNumber: receipt.blockNumber.toString(),
    deployer: account.address,
    timestamp: new Date().toISOString(),
    network: 'sepolia',
  };
  
  fs.writeFileSync(
    path.join(process.cwd(), 'deployment-info.json'),
    JSON.stringify(deploymentInfo, null, 2)
  );
  
  console.log('\n   Deployment info saved to deployment-info.json');
}

main().catch((error) => {
  console.error('Deployment failed:', error);
  process.exit(1);
});
