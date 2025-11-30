// SPDX-License-Identifier: BSD-3-Clause-Clear
pragma solidity ^0.8.24;

import {FHE, euint64, externalEuint64} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

contract CipherPayFHE is ZamaEthereumConfig {
    mapping(address => euint64) internal balances;
    mapping(address => uint64) public cleartextDeposits;
    mapping(address => bool) public withdrawPending;
    
    address public owner;
    
    event Deposit(address indexed user, uint64 amount);
    event PrivateTransfer(address indexed from, address indexed to);
    event WithdrawRequested(address indexed user, bytes32 balanceHandle, uint64 cleartextAmount);
    event WithdrawCompleted(address indexed user, uint64 amount);

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    function deposit() public payable {
        require(msg.value > 0, "Deposit amount must be > 0");
        require(msg.value <= type(uint64).max, "Deposit exceeds max (18.4 ETH)");
        
        uint64 scaledAmount = uint64(msg.value);
        euint64 amountEncrypted = FHE.asEuint64(scaledAmount);
        
        balances[msg.sender] = FHE.add(balances[msg.sender], amountEncrypted);
        cleartextDeposits[msg.sender] += scaledAmount;
        
        FHE.allowThis(balances[msg.sender]);
        FHE.allow(balances[msg.sender], msg.sender);
        
        emit Deposit(msg.sender, scaledAmount);
    }

    function transferEncrypted(
        externalEuint64 encryptedAmount,
        bytes calldata inputProof,
        address to,
        uint64 cleartextAmount
    ) public {
        require(cleartextDeposits[msg.sender] >= cleartextAmount, "Insufficient balance");
        
        euint64 amount = FHE.fromExternal(encryptedAmount, inputProof);
        
        balances[msg.sender] = FHE.sub(balances[msg.sender], amount);
        balances[to] = FHE.add(balances[to], amount);
        
        cleartextDeposits[msg.sender] -= cleartextAmount;
        cleartextDeposits[to] += cleartextAmount;
        
        FHE.allowThis(balances[msg.sender]);
        FHE.allowThis(balances[to]);
        FHE.allow(balances[msg.sender], msg.sender);
        FHE.allow(balances[to], to);
        
        emit PrivateTransfer(msg.sender, to);
    }

    function transferSimple(address to, uint64 amount) public {
        require(cleartextDeposits[msg.sender] >= amount, "Insufficient balance");
        
        euint64 encAmount = FHE.asEuint64(amount);
        
        balances[msg.sender] = FHE.sub(balances[msg.sender], encAmount);
        balances[to] = FHE.add(balances[to], encAmount);
        
        cleartextDeposits[msg.sender] -= amount;
        cleartextDeposits[to] += amount;
        
        FHE.allowThis(balances[msg.sender]);
        FHE.allowThis(balances[to]);
        FHE.allow(balances[msg.sender], msg.sender);
        FHE.allow(balances[to], to);
        
        emit PrivateTransfer(msg.sender, to);
    }

    function getBalanceHandle() public view returns (bytes32) {
        return FHE.toBytes32(balances[msg.sender]);
    }

    function getCleartextBalance() public view returns (uint64) {
        return cleartextDeposits[msg.sender];
    }

    function requestWithdrawAll() public {
        require(!withdrawPending[msg.sender], "Withdraw already pending");
        require(cleartextDeposits[msg.sender] > 0, "No balance to withdraw");
        
        euint64 bal = balances[msg.sender];
        bal = FHE.makePubliclyDecryptable(bal);
        withdrawPending[msg.sender] = true;
        
        bytes32 balHandle = FHE.toBytes32(bal);
        emit WithdrawRequested(msg.sender, balHandle, cleartextDeposits[msg.sender]);
    }

    function executeWithdraw(address user) external onlyOwner {
        require(withdrawPending[user], "No pending withdraw");
        
        uint64 amount = cleartextDeposits[user];
        require(amount > 0, "No balance to withdraw");
        require(address(this).balance >= amount, "Insufficient contract balance");
        
        withdrawPending[user] = false;
        cleartextDeposits[user] = 0;
        balances[user] = FHE.asEuint64(0);
        FHE.allowThis(balances[user]);
        FHE.allow(balances[user], user);
        
        (bool success, ) = user.call{value: amount}("");
        require(success, "Withdrawal failed");
        
        emit WithdrawCompleted(user, amount);
    }

    function selfWithdraw() public {
        require(withdrawPending[msg.sender], "Must request withdraw first");
        
        uint64 amount = cleartextDeposits[msg.sender];
        require(amount > 0, "No balance to withdraw");
        require(address(this).balance >= amount, "Insufficient contract balance");
        
        withdrawPending[msg.sender] = false;
        cleartextDeposits[msg.sender] = 0;
        balances[msg.sender] = FHE.asEuint64(0);
        FHE.allowThis(balances[msg.sender]);
        FHE.allow(balances[msg.sender], msg.sender);
        
        (bool success, ) = msg.sender.call{value: amount}("");
        require(success, "Withdrawal failed");
        
        emit WithdrawCompleted(msg.sender, amount);
    }

    receive() external payable {}
}
