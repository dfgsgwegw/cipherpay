# CipherPay - Private Payments with Fully Homomorphic Encryption

A privacy-preserving payment application built on Zama's fhEVM (Fully Homomorphic Encryption Virtual Machine). CipherPay enables confidential on-chain transfers where balances and transaction amounts remain encrypted.

## Overview

CipherPay demonstrates the power of FHE in blockchain applications by allowing users to:

- **Deposit ETH** - Convert public ETH to encrypted on-chain balance
- **Private Transfers** - Send funds with encrypted amounts (never revealed on-chain)
- **Withdraw** - Convert encrypted balance back to public ETH

All balance computations happen homomorphically on encrypted data, ensuring complete privacy.

## Technology Stack

### Smart Contracts
- **Solidity ^0.8.24** with Zama fhEVM libraries
- **FHE Operations**: `euint64` encrypted balances, `FHE.add()`, `FHE.sub()` for arithmetic
- **Zero-Knowledge Proofs**: Input validation via `inputProof` parameter
- **Access Control**: `FHE.allow()` and `FHE.allowThis()` for decryption permissions

### Frontend
- **React 18** with TypeScript
- **Vite** for development and building
- **wagmi + viem** for Ethereum wallet integration
- **Zama RelayerSDK** for client-side FHE encryption
- **TailwindCSS** + shadcn/ui for styling
- **Framer Motion** for animations

### Backend
- **Express.js** server
- **PostgreSQL** with Drizzle ORM (optional, for user data)

## Project Structure

```
├── contracts/                 # Solidity smart contracts
│   ├── CipherPayFHE.sol      # Main FHE contract (deployed)
│   ├── CipherPay.sol         # Alternative TFHE implementation
│   └── CipherPaySimplified.sol # Simplified version for testing
├── client/
│   ├── src/
│   │   ├── pages/            # React pages (Dashboard, Deposit, Transfer, Withdraw)
│   │   ├── lib/              # Contract ABI, fhEVM integration, wagmi config
│   │   └── components/       # UI components (shadcn/ui)
│   └── public/               # WASM files for FHE
├── script/                   # Deployment scripts
│   └── deploy-fhevm.ts       # Main deployment script
├── server/                   # Express backend
└── shared/                   # Shared types
```

## Smart Contract Features

### CipherPayFHE.sol

The main contract implements:

```solidity
// Deposit: Convert ETH to encrypted balance
function deposit() public payable

// Encrypted Transfer: Amount encrypted via FHE
function transferEncrypted(
    externalEuint64 encryptedAmount,
    bytes calldata inputProof,
    address to,
    uint64 cleartextAmount
) public

// Simple Transfer: Amount visible on-chain (faster)
function transferSimple(address to, uint64 amount) public

// Withdraw: Request and execute withdrawal
function requestWithdrawAll() public
function selfWithdraw() public
```

## Prerequisites

- Node.js 18+
- A wallet with Sepolia ETH (for gas fees)
- MetaMask or compatible Web3 wallet

## Installation

1. **Clone the repository**
```bash
git clone https://github.com/yourusername/cipherpay.git
cd cipherpay
```

2. **Install dependencies**
```bash
npm install
```

3. **Set up environment variables**
```bash
# Create .env file
cp .env.example .env

# Required variables:
DEPLOYER_PRIVATE_KEY=your_private_key_here
VITE_CIPHER_PAY_ADDRESS=deployed_contract_address
```

4. **Deploy the contract (optional - if deploying fresh)**
```bash
npx tsx script/deploy-fhevm.ts
```

5. **Run the development server**
```bash
npm run dev
```

The app will be available at `http://localhost:5000`

## Environment Variables

| Variable | Description |
|----------|-------------|
| `DEPLOYER_PRIVATE_KEY` | Private key for contract deployment |
| `VITE_CIPHER_PAY_ADDRESS` | Deployed CipherPayFHE contract address |
| `VITE_FHEVM_ENABLED` | Enable/disable fhEVM features (default: true) |

## Usage Guide

### 1. Connect Wallet
- Open the app and click "Connect Wallet"
- Ensure you're on Sepolia testnet

### 2. Deposit Funds
- Navigate to Deposit page
- Enter amount of ETH to deposit
- Confirm transaction - ETH converts to encrypted balance

### 3. Transfer (Private)
- Go to Transfer page
- Enter recipient address and amount
- Choose "Full FHE Encryption" mode for maximum privacy
- The amount is encrypted client-side before being sent to the blockchain

### 4. Withdraw
- Navigate to Withdraw page
- Request withdrawal to initiate the process
- Execute self-withdrawal to receive ETH back

## How FHE Works in CipherPay

1. **Encryption**: When you deposit, the amount is converted to an encrypted `euint64` type
2. **Homomorphic Operations**: Transfers use `FHE.add()` and `FHE.sub()` to update encrypted balances without decryption
3. **Zero-Knowledge Proofs**: Each encrypted input comes with a proof that validates the sender encrypted the value
4. **Access Control**: Only authorized addresses can request decryption of their balance

## Deployed Contract

- **Network**: Sepolia Testnet
- **Contract Address**: `0xfa734c931b9929a1c1df8fbb91bfb934dc270c3a`
- **Explorer**: [View on Etherscan](https://sepolia.etherscan.io/address/0xfa734c931b9929a1c1df8fbb91bfb934dc270c3a)

## Development

### Run locally
```bash
npm run dev
```

### Build for production
```bash
npm run build
```

### Deploy contract
```bash
npx tsx script/deploy-fhevm.ts
```

## Architecture

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│   React App     │────▶│  Zama RelayerSDK │────▶│  fhEVM Contract │
│   (Frontend)    │     │  (Encryption)    │     │  (Sepolia)      │
└─────────────────┘     └──────────────────┘     └─────────────────┘
        │                                                 │
        │                                                 │
        ▼                                                 ▼
┌─────────────────┐                              ┌─────────────────┐
│  wagmi + viem   │                              │ Zama Coprocessor│
│  (Web3 Client)  │                              │ (FHE Compute)   │
└─────────────────┘                              └─────────────────┘
```

## Security Considerations

- Private keys should never be committed to the repository
- The `cleartextDeposits` mapping is used for UI display only
- Actual balances are stored encrypted in the `balances` mapping
- All encrypted inputs require valid zero-knowledge proofs

## Resources

- [Zama fhEVM Documentation](https://docs.zama.org/protocol)
- [fhevm-contracts Library](https://github.com/zama-ai/fhevm-contracts)
- [fhevm-solidity Library](https://github.com/zama-ai/fhevm-solidity)
- [Zama Developer Program](https://www.zama.ai/programs/developer-program)

## License

BSD-3-Clause-Clear

---

Built with Zama fhEVM for the Zama Developer Program
