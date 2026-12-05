
import "dotenv/config";
import { prisma } from "./src/config/prisma.js";

async function main() {
  const email = "mayur@example.com";

  const user = await prisma.user.findUnique({
    where: { email },
    include: {
      githubInstallations: true,
    },
  });

  if (!user) {
    console.log("User not found");
    return;
  }

  console.log("\n========== USER ==========");
  console.log({
    id: user.id,
    email: user.email,
  });

  console.log("\n========== GITHUB INSTALLATIONS ==========");
  console.log(user.githubInstallations);

  console.log("\nInspection completed. No records deleted.");
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
