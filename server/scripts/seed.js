import { migrate } from "../db.js";
import { seedIfEmpty } from "../seed/seed.js";

migrate();
console.log(seedIfEmpty() ? "Demo tours and content were added." : "The database already has tours; nothing was changed.");
