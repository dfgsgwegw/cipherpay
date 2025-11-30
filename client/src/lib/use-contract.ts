import { useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { parseEther, toHex } from 'viem';
import { CIPHER_PAY_ADDRESS, CIPHER_PAY_ABI } from './contract';
import { useAccount } from 'wagmi';
import { useEncryptedInput, useFhevmStatus } from './fhevm';

export function useContractBalance() {
  const { address } = useAccount();
  
  const { data: cleartextBalance, refetch: refetchBalance } = useReadContract({
    address: CIPHER_PAY_ADDRESS as `0x${string}`,
    abi: CIPHER_PAY_ABI,
    functionName: 'getCleartextBalance',
    account: address,
    query: {
      enabled: !!address,
    },
  });

  const { data: balanceHandle, refetch: refetchHandle } = useReadContract({
    address: CIPHER_PAY_ADDRESS as `0x${string}`,
    abi: CIPHER_PAY_ABI,
    functionName: 'getBalanceHandle',
    account: address,
    query: {
      enabled: !!address,
    },
  });

  return {
    balance: cleartextBalance ? Number(cleartextBalance) / 1e18 : 0,
    balanceHandle: balanceHandle as string | undefined,
    refetch: () => {
      refetchBalance();
      refetchHandle();
    },
  };
}

export function useContractDeposit() {
  const { writeContract, data: hash, isPending, reset } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const deposit = async (amount: number) => {
    return writeContract({
      address: CIPHER_PAY_ADDRESS as `0x${string}`,
      abi: CIPHER_PAY_ABI,
      functionName: 'deposit',
      value: parseEther(amount.toString()),
      gas: BigInt(500000),
    });
  };

  return {
    deposit,
    isPending: isPending || isConfirming,
    isSuccess,
    hash,
    reset,
  };
}

export function useContractTransfer() {
  const { writeContract, data: hash, isPending, reset } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const transfer = async (to: string, amount: number) => {
    const amountWei = parseEther(amount.toString());
    const amountUint64 = BigInt(amountWei);

    return writeContract({
      address: CIPHER_PAY_ADDRESS as `0x${string}`,
      abi: CIPHER_PAY_ABI,
      functionName: 'transferSimple',
      args: [to as `0x${string}`, amountUint64],
      gas: BigInt(800000),
    });
  };

  return {
    transfer,
    isPending: isPending || isConfirming,
    isSuccess,
    hash,
    reset,
  };
}

export function useEncryptedTransfer() {
  const { writeContract, data: hash, isPending, reset } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });
  const { encryptAmount, isReady: fhevmReady, isLoading: fhevmLoading, error: fhevmError } = useEncryptedInput();
  const { isInitialized } = useFhevmStatus();

  const transferEncrypted = async (to: string, amount: number) => {
    if (!fhevmReady) {
      throw new Error('fhEVM not initialized. Please wait and try again.');
    }

    const amountWei = parseEther(amount.toString());
    const amountUint64 = BigInt(amountWei);

    const encrypted = await encryptAmount(amountUint64);
    if (!encrypted) {
      throw new Error('Failed to encrypt amount');
    }

    const handleHex = toHex(encrypted.handles[0]);
    const paddedHandle = handleHex.length < 66 
      ? ('0x' + handleHex.slice(2).padStart(64, '0')) as `0x${string}`
      : handleHex as `0x${string}`;
    const inputProof = toHex(encrypted.inputProof);

    return writeContract({
      address: CIPHER_PAY_ADDRESS as `0x${string}`,
      abi: CIPHER_PAY_ABI,
      functionName: 'transferEncrypted',
      args: [paddedHandle, inputProof as `0x${string}`, to as `0x${string}`, amountUint64],
      gas: BigInt(1000000),
    });
  };

  return {
    transferEncrypted,
    isPending: isPending || isConfirming,
    isSuccess,
    hash,
    reset,
    fhevmReady,
    fhevmLoading,
    fhevmError,
    isInitialized,
  };
}

export function useContractWithdraw() {
  const { writeContract, data: hash, isPending, reset } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const requestWithdraw = async () => {
    return writeContract({
      address: CIPHER_PAY_ADDRESS as `0x${string}`,
      abi: CIPHER_PAY_ABI,
      functionName: 'requestWithdrawAll',
      gas: BigInt(300000),
    });
  };

  const selfWithdraw = async () => {
    return writeContract({
      address: CIPHER_PAY_ADDRESS as `0x${string}`,
      abi: CIPHER_PAY_ABI,
      functionName: 'selfWithdraw',
      gas: BigInt(300000),
    });
  };

  return {
    requestWithdraw,
    selfWithdraw,
    isPending: isPending || isConfirming,
    isSuccess,
    hash,
    reset,
  };
}

export function useWithdrawPending() {
  const { address } = useAccount();
  
  const { data: isPending, refetch } = useReadContract({
    address: CIPHER_PAY_ADDRESS as `0x${string}`,
    abi: CIPHER_PAY_ABI,
    functionName: 'withdrawPending',
    args: address ? [address] : undefined,
  });

  return {
    isPending: isPending as boolean | undefined,
    refetch,
  };
}
