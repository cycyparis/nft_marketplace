import { ethers } from "hardhat";
import dotenv from "dotenv";

dotenv.config();

async function main() {
  const feeRecipient = process.env.FEE_RECIPIENT || process.env.PRIVATE_KEY_ADDRESS;
  if (!feeRecipient) {
    throw new Error("Missing fee recipient address. Set FEE_RECIPIENT or PRIVATE_KEY_ADDRESS in .env");
  }

  console.log(`Deploying NFTMarketplace with fee recipient: ${feeRecipient}`);
  const Marketplace = await ethers.getContractFactory("NFTMarketplace");
  const marketplace = await Marketplace.deploy(feeRecipient);

  await marketplace.waitForDeployment();
  console.log(`NFTMarketplace deployed at: ${marketplace.target}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

