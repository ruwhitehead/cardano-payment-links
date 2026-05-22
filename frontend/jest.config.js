/** @type {import('jest').Config} */
const config = {
  preset: "ts-jest",
  testEnvironment: "jsdom",
  roots: ["<rootDir>/tests/unit"],
  moduleNameMapper: { "^@/(.*)$": "<rootDir>/src/$1" },
  setupFilesAfterFramework: ["@testing-library/jest-dom"],
  collectCoverageFrom: ["src/**/*.ts", "src/**/*.tsx"],
  coverageThreshold: { global: { lines: 80 } },
};

module.exports = config;
