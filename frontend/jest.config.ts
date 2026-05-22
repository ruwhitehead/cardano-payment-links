import type { Config } from "jest";

const config: Config = {
  preset: "ts-jest",
  testEnvironment: "jsdom",
  roots: ["<rootDir>/tests/unit"],
  moduleNameMapper: { "^@/(.*)$": "<rootDir>/src/$1" },
  setupFilesAfterFramework: ["@testing-library/jest-dom"],
  collectCoverageFrom: ["src/**/*.ts", "src/**/*.tsx"],
  coverageThreshold: { global: { lines: 80 } },
};

export default config;
