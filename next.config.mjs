import { networkInterfaces } from "node:os";

export default {
  devIndicators: false,
  allowedDevOrigins: Object.values(networkInterfaces())
    .flat()
    .filter((address) => address?.family === "IPv4")
    .map((address) => address.address),
};
