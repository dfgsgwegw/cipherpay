import * as fs from 'fs';
import * as path from 'path';

async function main() {
  const etherscanApiKey = process.env.ETHERSCAN_API_KEY;
  
  if (!etherscanApiKey) {
    console.error('Error: ETHERSCAN_API_KEY environment variable not set');
    process.exit(1);
  }

  // Read deployment info
  const deploymentInfoPath = path.join(process.cwd(), 'deployment-info.json');
  if (!fs.existsSync(deploymentInfoPath)) {
    console.error('Error: deployment-info.json not found. Deploy the contract first.');
    process.exit(1);
  }

  const deploymentInfo = JSON.parse(fs.readFileSync(deploymentInfoPath, 'utf8'));
  const contractAddress = deploymentInfo.contractAddress;

  console.log('📝 Reading contract source...');
  
  const contractPath = path.join(process.cwd(), 'contracts', 'CipherPaySimplified.sol');
  const source = fs.readFileSync(contractPath, 'utf8');

  console.log(`🔍 Verifying contract at ${contractAddress}...`);

  // Use Etherscan API V2 endpoint
  const apiUrl = `https://api.etherscan.io/v2/api?chainid=11155111`;

  // Create Standard JSON Input (same settings as deployment script)
  const standardJsonInput = {
    language: 'Solidity',
    sources: {
      'CipherPay.sol': {
        content: source,
      },
    },
    settings: {
      optimizer: {
        enabled: true,
        runs: 200,
      },
      outputSelection: {
        '*': {
          '*': ['abi', 'evm.bytecode'],
        },
      },
    },
  };

  // Prepare the verification request with Standard JSON input
  const params = new URLSearchParams({
    apikey: etherscanApiKey,
    module: 'contract',
    action: 'verifysourcecode',
    contractaddress: contractAddress,
    sourceCode: JSON.stringify(standardJsonInput),
    codeformat: 'solidity-standard-json-input',
    contractname: 'CipherPay.sol:CipherPay',
    compilerversion: 'v0.8.30+commit.73712a01',
    licenseType: '11', // BSD-3-Clause-Clear
  });

  try {
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });

    const result = await response.json();
    
    if (result.status === '1') {
      console.log('✅ Verification submitted successfully!');
      console.log(`   GUID: ${result.result}`);
      console.log('\n   Checking verification status...');
      
      // Poll for verification result
      await checkVerificationStatus(etherscanApiKey, result.result);
    } else {
      console.error('❌ Verification failed:', result.result);
      
      if (result.result.includes('Already Verified')) {
        console.log('\n✅ Contract is already verified!');
        console.log(`   View on Etherscan: https://sepolia.etherscan.io/address/${contractAddress}#code`);
      }
    }
  } catch (error) {
    console.error('Error during verification:', error);
    process.exit(1);
  }
}

async function checkVerificationStatus(apiKey: string, guid: string) {
  const maxAttempts = 10;
  const apiUrl = `https://api.etherscan.io/v2/api?chainid=11155111`;
  
  for (let i = 0; i < maxAttempts; i++) {
    await new Promise(r => setTimeout(r, 3000)); // Wait 3 seconds between checks
    
    const params = new URLSearchParams({
      apikey: apiKey,
      module: 'contract',
      action: 'checkverifystatus',
      guid: guid,
    });

    try {
      const response = await fetch(`${apiUrl}&${params.toString()}`);
      const result = await response.json();
      
      if (result.result === 'Pending in queue') {
        console.log(`   Attempt ${i + 1}/${maxAttempts}: Still pending...`);
        continue;
      }
      
      if (result.result === 'Pass - Verified') {
        const deploymentInfo = JSON.parse(fs.readFileSync('deployment-info.json', 'utf8'));
        console.log('\n🎉 Contract verified successfully!');
        console.log(`   View on Etherscan: https://sepolia.etherscan.io/address/${deploymentInfo.contractAddress}#code`);
        return;
      }
      
      console.log(`   Status: ${result.result}`);
      
      if (result.result.includes('Fail')) {
        console.error('\n❌ Verification failed:', result.result);
        return;
      }
    } catch (error) {
      console.error('Error checking status:', error);
    }
  }
  
  console.log('\n⏳ Verification is still processing. Check Etherscan in a few minutes.');
}

main().catch((error) => {
  console.error('Verification failed:', error);
  process.exit(1);
});
