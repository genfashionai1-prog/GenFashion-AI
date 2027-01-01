// Generate an offline editor schema from the project's installed TypeScript.
// TypeScript remains the authority for configuration validation.
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

function optionSchema(option) {
  const type = option.type;
  if (type instanceof Map) {
    const keys = [...type.keys()].filter(key => typeof key === "string");
    const pattern = keys.map(key => [...key].map(c =>
      /[a-z]/i.test(c) ? "[" + c.toLowerCase() + c.toUpperCase() + "]" : c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    ).join("")).join("|");
    return { type: "string", pattern: "^(?:" + pattern + ")$" };
  }
  if (type === "list") return { type: "array", items: optionSchema(option.element) };
  if (type === "object" && option.name === "paths") {
    return { type: "object", additionalProperties: { type: "array", items: { type: "string" } } };
  }
  if (["boolean", "number", "string", "object"].includes(type)) return { type };
  return {};
}

const strings = { type: "array", items: { type: "string" } };
const properties = Object.fromEntries(ts.optionDeclarations.map(option => [option.name, optionSchema(option)]));
const schema = {
  title: "Local TypeScript configuration schema",
  description: "Editor assistance generated from the installed TypeScript compiler options.",
  type: "object",
  properties: {
    "$schema": { type: "string" },
    extends: { anyOf: [{ type: "string" }, strings] },
    compilerOptions: { type: "object", properties, additionalProperties: false },
    files: strings, include: strings, exclude: strings,
    references: { type: "array", items: { type: "object", properties: {
      path: { type: "string" }, prepend: { type: "boolean" }, circular: { type: "boolean" },
    }, required: ["path"], additionalProperties: false } },
    compileOnSave: { type: "boolean" },
    typeAcquisition: { type: "object" }, watchOptions: { type: "object" },
    buildOptions: { type: "object" },
  },
  additionalProperties: true,
};
const dir = path.join(__dirname, "..", "schemas");
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, "tsconfig.schema.json"), JSON.stringify(schema, null, 2) + "\n");
