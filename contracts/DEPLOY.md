# Deployment Instructions

Since this is a frontend prototype, we cannot deploy directly to the live blockchain from this environment without exposing private keys. 

However, you can deploy the generated contract `contracts/CipherPay.sol` using **Remix IDE** or a local **Hardhat** setup.

## Option 1: Deploy with Remix (Easiest)

1.  Go to [Remix IDE](https://remix.ethereum.org).
2.  Create a new file `CipherPay.sol`.
3.  Copy the content from `contracts/CipherPay.sol` in this project.
4.  Install the `fhevm` library in Remix or use the Zama Remix Plugin if available.
    *   *Note: You will need the specific Zama fhEVM libraries available in your compile path.*
5.  Compile the contract.
6.  Connect MetaMask (Sepolia Testnet).
7.  Deploy.

## Option 2: Local Deployment (Advanced)

1.  Clone this repo locally.
2.  Install Hardhat: `npm install --save-dev hardhat`
3.  Install Zama fhEVM contracts: `npm install fhevm`
4.  Create a `hardhat.config.ts` with your Sepolia private key (use `.env`).
5.  Write a deploy script:

```typescript
import { ethers } from "hardhat";

async function main() {
  const factory = await ethers.getContractFactory("CipherPay");
  const contract = await factory.deploy();
  await contract.waitForDeployment();
  console.log("CipherPay deployed to:", await contract.getAddress());
}

main();
```

6.  Run: `npx hardhat run scripts/deploy.ts --network sepolia`
