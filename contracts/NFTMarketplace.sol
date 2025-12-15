// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/// @title Minimal NFT marketplace with a 2.5% fee
/// @notice Supports listing, buying, and canceling ERC721 tokens
contract NFTMarketplace is ReentrancyGuard, Ownable {
    struct Listing {
        address seller;
        uint256 price;
        bool active;
        bool sold;
    }

    uint256 public constant FEE_BASIS_POINTS = 250; // 2.5% of sale price
    uint256 public constant BASIS_POINTS = 10_000;
    address payable public immutable feeRecipient;

    // nftAddress => tokenId => listing
    mapping(address => mapping(uint256 => Listing)) public listings;

    event List(address indexed nft, uint256 indexed tokenId, address indexed seller, uint256 price);
    event Sale(address indexed nft, uint256 indexed tokenId, address indexed buyer, uint256 price, uint256 fee);
    event Cancel(address indexed nft, uint256 indexed tokenId, address indexed seller);

    constructor(address payable _feeRecipient) Ownable(msg.sender) {
        require(_feeRecipient != address(0), "Invalid fee recipient");
        feeRecipient = _feeRecipient;
    }

    /**
     * @notice List an NFT for sale
     * @param nft Address of the ERC721 contract
     * @param tokenId Token ID to list
     * @param price Sale price in wei
     */
    function listNFT(address nft, uint256 tokenId, uint256 price) external nonReentrant {
        require(price > 0, "Price must be greater than zero");

        IERC721 token = IERC721(nft);
        address owner = token.ownerOf(tokenId);
        require(owner == msg.sender, "Only owner can list");
        require(_isApproved(token, tokenId), "Marketplace not approved");

        Listing storage listing = listings[nft][tokenId];
        require(!listing.active, "Already listed");

        listings[nft][tokenId] = Listing({seller: msg.sender, price: price, active: true, sold: false});

        emit List(nft, tokenId, msg.sender, price);
    }

    /**
     * @notice Buy a listed NFT
     * @param nft Address of the ERC721 contract
     * @param tokenId Token ID to purchase
     */
    function buyNFT(address nft, uint256 tokenId) external payable nonReentrant {
        Listing storage listing = listings[nft][tokenId];
        require(listing.active, "Not listed");
        require(!listing.sold, "Already sold");
        require(msg.value == listing.price, "Incorrect payment");

        listing.active = false;
        listing.sold = true;

        uint256 feeAmount = (listing.price * FEE_BASIS_POINTS) / BASIS_POINTS;
        uint256 sellerAmount = listing.price - feeAmount;

        IERC721(nft).safeTransferFrom(listing.seller, msg.sender, tokenId);

        _payout(listing.seller, sellerAmount);
        _payout(feeRecipient, feeAmount);

        emit Sale(nft, tokenId, msg.sender, listing.price, feeAmount);
    }

    /**
     * @notice Cancel an active listing
     * @param nft Address of the ERC721 contract
     * @param tokenId Token ID to cancel
     */
    function cancelListing(address nft, uint256 tokenId) external nonReentrant {
        Listing storage listing = listings[nft][tokenId];
        require(listing.active, "Not listed");
        require(!listing.sold, "Already sold");
        require(listing.seller == msg.sender, "Only seller can cancel");

        listing.active = false;

        emit Cancel(nft, tokenId, msg.sender);
    }

    function _isApproved(IERC721 token, uint256 tokenId) private view returns (bool) {
        return token.getApproved(tokenId) == address(this) || token.isApprovedForAll(token.ownerOf(tokenId), address(this));
    }

    function _payout(address to, uint256 amount) private {
        (bool ok, ) = payable(to).call{value: amount}("");
        require(ok, "Transfer failed");
    }
}

