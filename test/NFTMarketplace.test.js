import { expect } from "chai";
import { ethers } from "hardhat";

describe("NFTMarketplace", function () {
  const price = ethers.parseEther("1");
  const feeBps = 250n;
  const basis = 10_000n;
  let deployer, seller, buyer, feeRecipient;
  let nft, marketplace;

  beforeEach(async () => {
    [deployer, seller, buyer, feeRecipient] = await ethers.getSigners();

    const MockNFT = await ethers.getContractFactory("MockNFT");
    nft = await MockNFT.deploy();

    const NFTMarketplace = await ethers.getContractFactory("NFTMarketplace");
    marketplace = await NFTMarketplace.deploy(feeRecipient.address);

    const tokenId = await nft.connect(seller).mint(seller.address);
    await nft.connect(seller).approve(marketplace.target, tokenId);
  });

  async function listToken(tokenId = 1n) {
    return marketplace.connect(seller).listNFT(nft.target, tokenId, price);
  }

  it("lists an NFT with correct metadata", async () => {
    await expect(listToken())
      .to.emit(marketplace, "List")
      .withArgs(nft.target, 1n, seller.address, price);

    const listing = await marketplace.listings(nft.target, 1n);
    expect(listing.seller).to.equal(seller.address);
    expect(listing.price).to.equal(price);
    expect(listing.active).to.be.true;
    expect(listing.sold).to.be.false;
  });

  it("processes a purchase, transfers NFT, and pays out with fee", async () => {
    await listToken();
    const sellerStart = await ethers.provider.getBalance(seller.address);
    const feeStart = await ethers.provider.getBalance(feeRecipient.address);

    const tx = await marketplace.connect(buyer).buyNFT(nft.target, 1n, { value: price });
    await expect(tx)
      .to.emit(marketplace, "Sale")
      .withArgs(nft.target, 1n, buyer.address, price, (price * feeBps) / basis);

    expect(await nft.ownerOf(1n)).to.equal(buyer.address);

    const sellerEnd = await ethers.provider.getBalance(seller.address);
    const feeEnd = await ethers.provider.getBalance(feeRecipient.address);

    const feeAmount = (price * feeBps) / basis;
    expect(sellerEnd - sellerStart).to.equal(price - feeAmount);
    expect(feeEnd - feeStart).to.equal(feeAmount);
  });

  it("reverts buying an unlisted token", async () => {
    await expect(marketplace.connect(buyer).buyNFT(nft.target, 1n, { value: price })).to.be.revertedWith(
      "Not listed"
    );
  });

  it("allows seller to cancel a listing", async () => {
    await listToken();
    await expect(marketplace.connect(seller).cancelListing(nft.target, 1n))
      .to.emit(marketplace, "Cancel")
      .withArgs(nft.target, 1n, seller.address);

    const listing = await marketplace.listings(nft.target, 1n);
    expect(listing.active).to.be.false;
  });

  it("prevents listing without approval", async () => {
    const tokenId = await nft.connect(seller).mint(seller.address);
    await expect(
      marketplace.connect(seller).listNFT(nft.target, tokenId, price)
    ).to.be.revertedWith("Marketplace not approved");
  });

  it("prevents non-seller from canceling", async () => {
    await listToken();
    await expect(marketplace.connect(buyer).cancelListing(nft.target, 1n)).to.be.revertedWith("Only seller can cancel");
  });
});

