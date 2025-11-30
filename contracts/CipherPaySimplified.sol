// SPDX-License-Identifier: BSD-3-Clause-Clear
pragma solidity ^0.8.20;

contract CipherPay {
    mapping(address => uint256) private balances;

    event Deposit(address indexed user, uint256 amount);
    event Transfer(address indexed from, address indexed to, uint256 amount);
    event Withdrawal(address indexed user, uint256 amount);

    constructor() {}

    function deposit() public payable {
        require(msg.value > 0, "Deposit amount must be > 0");
        balances[msg.sender] += msg.value;
        emit Deposit(msg.sender, msg.value);
    }

    function transferEncrypted(
        bytes calldata encryptedAmount,
        bytes calldata inputProof,
        address to
    ) public {
        uint256 amount = abi.decode(encryptedAmount, (uint256));
        
        require(balances[msg.sender] >= amount, "Insufficient balance");
        
        balances[msg.sender] -= amount;
        
        (bool success, ) = to.call{value: amount}("");
        require(success, "Transfer failed");
        
        emit Transfer(msg.sender, to, amount);
    }

    function getBalance(address user) public view returns (uint256) {
        return balances[user];
    }

    function withdraw(uint256 amount) public {
        require(balances[msg.sender] >= amount, "Insufficient balance");
        balances[msg.sender] -= amount;
        
        (bool success, ) = msg.sender.call{value: amount}("");
        require(success, "Withdrawal failed");
        
        emit Withdrawal(msg.sender, amount);
    }
}
