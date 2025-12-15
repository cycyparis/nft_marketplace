# NFT Marketplace

A production-ready, minimal NFT marketplace smart contract project built with Solidity, Hardhat, and Ethers.js. It supports listing ERC721 tokens, buying, and canceling listings while enforcing a 2.5% marketplace fee.

## Features
- 🛒 List, buy, and cancel ERC721 NFTs
- 💰 Built-in 2.5% marketplace fee with configurable recipient
- 🧾 Clear events for `List`, `Sale`, and `Cancel`
- 🛡️ Reentrancy-safe payouts and approval checks
- 🧪 Comprehensive Hardhat + Chai test suite

## Tech Stack
- Solidity
- Hardhat
- Ethers.js

## Installation
```bash
npm install
```

## Compile
```bash
npx hardhat compile
```

## Test
```bash
npx hardhat test
```

## Deploy (Sepolia)
```bash
npx hardhat run scripts/deploy.js --network sepolia
```

## Contract Architecture
- `NFTMarketplace` holds listings in a mapping keyed by NFT address and tokenId.
- Each `Listing` stores seller, price, active flag, and sold flag.
- Buying calculates a 2.5% fee, transfers the NFT via `safeTransferFrom`, and pays seller + fee recipient using pull-style `call`.
- Reentrancy is blocked via `ReentrancyGuard`; approvals are enforced before listing.

## Example Usage
```js
// Listing
await marketplace.connect(seller).listNFT(nftAddress, tokenId, ethers.parseEther("1"));

// Buying
await marketplace.connect(buyer).buyNFT(nftAddress, tokenId, { value: ethers.parseEther("1") });

// Cancel
await marketplace.connect(seller).cancelListing(nftAddress, tokenId);
```

## Screenshots / Code Examples
- See `contracts/NFTMarketplace.sol` and `test/NFTMarketplace.test.js` for full reference implementations.

## License
MIT

