import { useState, useEffect, useCallback, useRef } from 'react';
import { useAccount, useWalletClient } from 'wagmi';
import { CIPHER_PAY_ADDRESS } from './contract';

declare global {
  interface Window {
    RelayerSDK: any;
    relayerSDK: any;
  }
}

type FhevmInstance = any;

const SEPOLIA_FHEVM_CONFIG = {
  aclContractAddress: '0x687820221192C5B662b25367F70076A37bc79b6c',
  kmsContractAddress: '0x1364cBBf2cDF5032C47d8226a6f6FBD2AFCDacAC',
  inputVerifierContractAddress: '0xbc91f3daD1A5F19F8390c400196e58073B6a0BC4',
  verifyingContractAddressDecryption: '0xb6E160B1ff80D67Bfe90A85eE06Ce0A2613607D1',
  verifyingContractAddressInputVerification: '0x7048C39f048125eDa9d678AEbaDfB22F7900a29F',
  chainId: 11155111,
  gatewayChainId: 55815,
  network: 'https://eth-sepolia.public.blastapi.io',
  relayerUrl: 'https://relayer.testnet.zama.cloud',
};

let fhevmInstance: FhevmInstance | null = null;
let initPromise: Promise<void> | null = null;
let publicKeyReady = false;
let initError: Error | null = null;

function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(`Timeout: ${message} after ${ms}ms`)), ms)
    ),
  ]);
}

async function initializeFhevm(): Promise<void> {
  if (fhevmInstance && publicKeyReady) {
    console.log('fhEVM already initialized');
    return;
  }
  
  if (initPromise) return initPromise;
  
  initPromise = (async () => {
    try {
      console.log('Starting fhEVM initialization with CDN SDK...');
      
      if (typeof window === 'undefined' || !window.ethereum) {
        throw new Error('Ethereum provider not found. Please connect your wallet.');
      }
      
      const sdk = window.RelayerSDK || window.relayerSDK;
      if (!sdk) {
        throw new Error('RelayerSDK not loaded from CDN. Please refresh the page.');
      }
      
      const { initSDK, createInstance, SepoliaConfig } = sdk;
      
      console.log('Initializing SDK...');
      await withTimeout(initSDK(), 15000, 'initSDK');
      console.log('SDK initialized, creating instance...');
      
      const config = { ...SepoliaConfig, network: window.ethereum };
      
      fhevmInstance = await withTimeout(
        createInstance(config),
        30000,
        'createInstance'
      );
      console.log('fhEVM instance created successfully');
      publicKeyReady = true;
      initError = null;
    } catch (error) {
      console.error('Failed to initialize fhEVM:', error);
      initError = error instanceof Error ? error : new Error('Unknown fhEVM error');
      initPromise = null;
      throw error;
    }
  })();
  
  return initPromise;
}

export function getFhevmError(): Error | null {
  return initError;
}

export function useFhevmInstance() {
  const [instance, setInstance] = useState<FhevmInstance | null>(fhevmInstance);
  const [isLoading, setIsLoading] = useState(!fhevmInstance);
  const [error, setError] = useState<Error | null>(initError);
  const initAttempted = useRef(false);

  useEffect(() => {
    if (initAttempted.current && fhevmInstance) {
      return;
    }
    
    let mounted = true;
    initAttempted.current = true;

    const init = async () => {
      try {
        setIsLoading(true);
        await initializeFhevm();
        if (mounted && fhevmInstance) {
          setInstance(fhevmInstance);
          setError(null);
          console.log('useFhevmInstance: instance set successfully');
        }
      } catch (err) {
        if (mounted) {
          const errObj = err instanceof Error ? err : new Error('Failed to initialize fhEVM');
          setError(errObj);
          console.error('useFhevmInstance error:', errObj.message);
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    };

    init();

    return () => {
      mounted = false;
    };
  }, []);

  return { instance, isLoading, error };
}

export function useEncryptedInput() {
  const { instance, isLoading: instanceLoading, error: instanceError } = useFhevmInstance();
  const { address } = useAccount();
  const { data: walletClient, isLoading: walletLoading } = useWalletClient();

  useEffect(() => {
    console.log('useEncryptedInput status:', {
      hasInstance: !!instance,
      instanceLoading,
      instanceError: instanceError?.message,
      address,
      hasWalletClient: !!walletClient,
      walletLoading,
    });
  }, [instance, instanceLoading, instanceError, address, walletClient, walletLoading]);

  const encryptAmount = useCallback(async (amount: bigint): Promise<{ handles: Uint8Array[]; inputProof: Uint8Array } | null> => {
    if (!instance || !address || !walletClient) {
      console.error('Missing requirements for encryption:', { instance: !!instance, address, walletClient: !!walletClient });
      return null;
    }

    try {
      const contractAddress = CIPHER_PAY_ADDRESS as `0x${string}`;
      const input = instance.createEncryptedInput(contractAddress, address);
      input.add64(amount);
      const encrypted = await input.encrypt();
      
      return {
        handles: encrypted.handles,
        inputProof: encrypted.inputProof,
      };
    } catch (error) {
      console.error('Encryption failed:', error);
      throw error;
    }
  }, [instance, address, walletClient]);

  const isReady = !!instance && !!address && !!walletClient;
  const isLoading = instanceLoading || walletLoading;

  return {
    encryptAmount,
    isReady,
    isLoading,
    error: instanceError,
  };
}

export function useFhevmStatus() {
  const { instance, isLoading, error } = useFhevmInstance();
  const { address } = useAccount();
  const { data: walletClient } = useWalletClient();
  const [hasPublicKey, setHasPublicKey] = useState(false);

  useEffect(() => {
    if (instance) {
      const pubKey = instance.getPublicKey();
      setHasPublicKey(!!pubKey && !!pubKey.publicKey);
    }
  }, [instance]);

  return {
    isInitialized: !!instance,
    isConnected: !!address && !!walletClient,
    isReady: !!instance && !!address && !!walletClient && hasPublicKey,
    hasPublicKey,
    isLoading,
    error,
    config: SEPOLIA_FHEVM_CONFIG,
  };
}
