import fs from 'fs';
import path from 'path';
import solc from 'solc';

const contractPath = path.resolve('contracts', 'CipherPay.sol');
const source = fs.readFileSync(contractPath, 'utf8');

function findImports(importPath: string) {
  try {
    let filePath = importPath;
    if (importPath.startsWith('fhevm/')) {
       filePath = path.resolve('node_modules', importPath);
    } else {
       filePath = path.resolve('contracts', importPath);
    }
    
    if (fs.existsSync(filePath)) {
      return { contents: fs.readFileSync(filePath, 'utf8') };
    }
    return { error: 'File not found' };
  } catch (e) {
    return { error: e.message };
  }
}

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
        '*': ['*'],
      },
    },
  },
};

console.log('Compiling CipherPay.sol...');
const output = JSON.parse(solc.compile(JSON.stringify(input), { import: findImports }));

if (output.errors) {
  output.errors.forEach((err: any) => {
    if (err.severity === 'error') {
        console.error(err.formattedMessage);
    } else {
        console.warn(err.formattedMessage);
    }
  });
  if (output.errors.some((err: any) => err.severity === 'error')) {
    process.exit(1);
  }
}

const contract = output.contracts['CipherPay.sol']['CipherPay'];
const artifact = {
  abi: contract.abi,
  bytecode: contract.evm.bytecode.object,
};

const outputPath = path.resolve('client', 'src', 'lib', 'CipherPayArtifact.json');
fs.writeFileSync(outputPath, JSON.stringify(artifact, null, 2));
console.log(`Contract compiled! Artifact saved to ${outputPath}`);
