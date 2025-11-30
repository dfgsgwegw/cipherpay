import { createWalletClient, createPublicClient, http } from 'viem';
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

  if (!privateKey.startsWith('0x')) {
    privateKey = `0x${privateKey}`;
  }

  console.log('📝 Compiling fhEVM contract...');
  
  const contractPath = path.join(process.cwd(), 'contracts', 'CipherPayFHE.sol');
  const source = fs.readFileSync(contractPath, 'utf8');

  function findImports(importPath: string) {
    try {
      let resolvedPath: string;
      
      if (importPath.startsWith('@fhevm/solidity/')) {
        resolvedPath = path.join(process.cwd(), 'node_modules', importPath);
      } else {
        resolvedPath = path.join(process.cwd(), 'node_modules', importPath);
      }
      
      if (fs.existsSync(resolvedPath)) {
        return { contents: fs.readFileSync(resolvedPath, 'utf8') };
      }
      
      return { error: `File not found: ${importPath}` };
    } catch (e: any) {
      return { error: e.message };
    }
  }

  const input = {
    language: 'Solidity',
    sources: {
      'CipherPayFHE.sol': {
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
        runs: 800,
      },
      evmVersion: 'cancun',
    },
  };

  const output = JSON.parse(solc.compile(JSON.stringify(input), { import: findImports }));

  if (output.errors) {
    const errors = output.errors.filter((e: any) => e.severity === 'error');
    if (errors.length > 0) {
      console.error('Compilation errors:');
      errors.forEach((err: any) => console.error(err.formattedMessage));
      process.exit(1);
    }
    
    output.errors.filter((e: any) => e.severity === 'warning').forEach((warn: any) => {
      console.warn('⚠️ Warning:', warn.formattedMessage);
    });
  }

  const contract = output.contracts['CipherPayFHE.sol']['CipherPayFHE'];
  
  if (!contract) {
    console.error('Contract not found in compilation output');
    console.log('Available contracts:', Object.keys(output.contracts['CipherPayFHE.sol'] || {}));
    process.exit(1);
  }
  
  const abi = contract.abi;
  const bytecode = `0x${contract.evm.bytecode.object}`;

  console.log('✅ Contract compiled successfully');
  console.log('📦 Deploying to Sepolia with fhEVM coprocessor...');

  const account = privateKeyToAccount(privateKey as `0x${string}`);
  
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
    console.error('\n❌ Error: Deployer account has no ETH.');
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

  console.log('\n🎉 fhEVM Contract deployed successfully!');
  console.log(`   Contract address: ${receipt.contractAddress}`);
  console.log(`   Block number: ${receipt.blockNumber}`);
  console.log(`   Gas used: ${receipt.gasUsed}`);
  
  console.log('\n📋 Next steps:');
  console.log('   1. Update VITE_CIPHER_PAY_ADDRESS:');
  console.log(`      ${receipt.contractAddress}`);
  
  fs.writeFileSync(
    path.join(process.cwd(), 'client', 'src', 'lib', 'CipherPayFHEAbi.json'),
    JSON.stringify(abi, null, 2)
  );
  console.log('\n   ABI saved to client/src/lib/CipherPayFHEAbi.json');
  
  const deploymentInfo = {
    contractAddress: receipt.contractAddress,
    transactionHash: hash,
    blockNumber: receipt.blockNumber.toString(),
    deployer: account.address,
    timestamp: new Date().toISOString(),
    network: 'sepolia',
    type: 'fhevm-0.9',
  };
  
  fs.writeFileSync(
    path.join(process.cwd(), 'deployment-fhevm.json'),
    JSON.stringify(deploymentInfo, null, 2)
  );
  
  console.log('   Deployment info saved to deployment-fhevm.json');
}

main().catch((error) => {
  console.error('Deployment failed:', error);
  process.exit(1);
});
