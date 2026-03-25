// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract PasswordManager {
    
    // struct for password
    struct PasswordEntry {
    string websiteName;
        string userName;
      string pwd;
    }

    // mapping of user to passwords
    mapping(address => PasswordEntry[]) private userPasswords;

    // function to add password
        function addPassword(string memory website, string memory username, string memory password) public {
        PasswordEntry memory newEntry = PasswordEntry(website, username, password);
    userPasswords[msg.sender].push(newEntry);
    }

    // function to get passwords
    function getPasswords() public view returns (PasswordEntry[] memory) {
return userPasswords[msg.sender];
    }
}
