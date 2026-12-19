import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const cwd = process.cwd();
const outDir = path.join(os.tmpdir(), "fog-mode-unit-tests");
const tscBin = path.join(
  cwd,
  "node_modules",
  ".bin",
  process.platform === "win32" ? "tsc.cmd" : "tsc"
);

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

const testFiles = [
  "connectionRiskEngine.test.ts",
  "reportValidation.test.ts",
  "dynamoAdapters.test.ts",
  "lambdaHandlers.test.ts",
  "notifications.test.ts",
  "lokoProvider.test.ts",
  "unifiedJourney.test.ts",
  "railwaySimulation.test.ts",
  "awsIntegration.test.ts",
];

const tsconfig = {
  compilerOptions: {
    outDir,
    rootDir: cwd,
    module: "commonjs",
    moduleResolution: "node",
    target: "es2022",
    esModuleInterop: true,
    strict: true,
    skipLibCheck: true,
    types: ["node"],
    typeRoots: [path.join(cwd, "node_modules", "@types")],
    baseUrl: cwd,
    paths: {
      "@/*": ["src/*"],
    },
  },
  files: [
    path.join(cwd, "src", "types", "api.ts"),
    path.join(cwd, "src", "types", "risk.ts"),
    path.join(cwd, "src", "types", "journey.ts"),
    path.join(cwd, "src", "types", "report.ts"),
    path.join(cwd, "src", "types", "notification.ts"),
    path.join(cwd, "src", "types", "railway.ts"),
    path.join(cwd, "src", "types", "railwayNetwork.ts"),
    path.join(
      cwd,
      "src",
      "features",
      "simulation",
      "services",
      "railwayNetworkService.ts"
    ),
    path.join(cwd, "src", "features", "risk-engine", "types", "riskEngine.ts"),
    path.join(cwd, "src", "features", "risk-engine", "config", "thresholds.ts"),
    path.join(
      cwd,
      "src",
      "features",
      "risk-engine",
      "services",
      "connectionRiskEngine.ts"
    ),
    path.join(
      cwd,
      "src",
      "features",
      "journeys",
      "services",
      "journeyBuilder.ts"
    ),
    path.join(
      cwd,
      "src",
      "features",
      "journeys",
      "schemas",
      "journeyValidation.ts"
    ),
    path.join(
      cwd,
      "src",
      "features",
      "journeys",
      "services",
      "unifiedJourneyService.ts"
    ),
    path.join(
      cwd,
      "src",
      "features",
      "reports",
      "schemas",
      "reportValidation.ts"
    ),
    path.join(
      cwd,
      "src",
      "features",
      "notifications",
      "services",
      "notificationEngine.ts"
    ),
    path.join(
      cwd,
      "src",
      "features",
      "tracking",
      "services",
      "liveTrackingService.ts"
    ),
    path.join(
      cwd,
      "src",
      "infrastructure",
      "adapters",
      "lokoRailwayProvider.ts"
    ),
    path.join(cwd, "src", "lib", "api", "fogModeApiClient.ts"),
    path.join(cwd, "src", "lib", "storage", "localJourneyStorage.ts"),
    path.join(cwd, "src", "lib", "storage", "localReportStorage.ts"),
    path.join(cwd, "src", "lib", "storage", "journeyRepositoryClient.ts"),
    path.join(cwd, "src", "lib", "storage", "reportRepositoryClient.ts"),
    path.join(cwd, "src", "infrastructure", "aws", "dynamodb", "types.ts"),
    path.join(
      cwd,
      "src",
      "infrastructure",
      "aws",
      "dynamodb",
      "awsSdkDynamoClient.ts"
    ),
    path.join(
      cwd,
      "src",
      "infrastructure",
      "aws",
      "dynamodb",
      "dynamoJourneyRepository.ts"
    ),
    path.join(
      cwd,
      "src",
      "infrastructure",
      "aws",
      "dynamodb",
      "dynamoReportRepository.ts"
    ),
    path.join(cwd, "src", "infrastructure", "aws", "lambda", "http.ts"),
    path.join(cwd, "src", "infrastructure", "aws", "lambda", "validators.ts"),
    path.join(cwd, "src", "infrastructure", "aws", "lambda", "handlers.ts"),
    path.join(cwd, "src", "infrastructure", "aws", "lambda", "entrypoint.ts"),
    path.join(cwd, "src", "infrastructure", "aws", "notifications", "types.ts"),
    path.join(
      cwd,
      "src",
      "infrastructure",
      "aws",
      "notifications",
      "scheduledCheckHandler.ts"
    ),
    ...testFiles.map((file) => path.join(cwd, "tests", "unit", file)),
  ],
};

const tsconfigPath = path.join(outDir, "tsconfig.json");
fs.writeFileSync(tsconfigPath, JSON.stringify(tsconfig));

execFileSync(tscBin, ["-p", tsconfigPath], {
  stdio: "inherit",
  shell: process.platform === "win32",
});

const loaderPath = path.join(outDir, "alias-loader.cjs");
const loaderSource = `
const Module = require("node:module");
const path = require("node:path");
const base = path.join(${JSON.stringify(outDir)}, "src");
const original = Module._resolveFilename;
Module._resolveFilename = function (request, parent, isMain, options) {
  if (typeof request === "string" && request.startsWith("@/")) {
    return original.call(this, path.join(base, request.slice(2)), parent, isMain, options);
  }
  return original.call(this, request, parent, isMain, options);
};
`;
fs.writeFileSync(loaderPath, loaderSource);

const compiledTests = testFiles.map((file) =>
  path.join(outDir, "tests", "unit", file.replace(/\.ts$/, ".js"))
);

execFileSync(process.execPath, ["-r", loaderPath, "--test", ...compiledTests], {
  stdio: "inherit",
  env: {
    ...process.env,
    NODE_PATH: path.join(cwd, "node_modules"),
  },
});
