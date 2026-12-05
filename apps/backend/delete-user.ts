
import "dotenv/config";
import { prisma } from "./src/config/prisma.js";

async function main() {
  const email = "mayur@example.com";

  console.log("Checking user...");

  const user = await prisma.user.findUnique({
    where: { email },
    include: {
      githubInstallations: true,
      repositories: true,
    },
  });

  if (!user) {
    console.log("User not found. Nothing to delete.");
    return;
  }

  console.log("\nRecords to be deleted:");
  console.log("User:", user.email);
  console.log("GitHub Installations:", user.githubInstallations.length);
  console.log("Repositories:", user.repositories.length);

  const deleted = await prisma.user.delete({
    where: { email },
  });

  console.log("\nUser deleted:", deleted.email);

  // Verify deletion
  const remainingUser = await prisma.user.findUnique({
    where: { email },
  });

  console.log(
    remainingUser
      ? "ERROR: User still exists"
      : "SUCCESS: User and cascading records deleted"
  );
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
