import fs from "fs";
import path from "path";

const entryPath = "./src/";
const graphFiles = [];
const distDirectory = "./dist";

const buildDependencyGraph = async (entryFile, isRoot) => {
  let id = 1;

  // Read file based on entry point
  const fileData = await fs.promises.readFile(entryFile, "utf-8");
  const files = fileData.toString().match(/[\w/-]+\.js/g); // Check if the file has imports

  // Get all the imports and add pathname
  const importFiles = files?.map((fileImport) => {
    const pathName = path.join(entryPath, fileImport);
    return pathName;
  });

  // Add the nested files to the graph
  const nestedFiles = importFiles?.map((file) =>
    buildDependencyGraph(file, false)
  );
  if (nestedFiles) {
    await Promise.all(nestedFiles);
  }

  const mappings = importFiles?.reduce((acc, file) => {
    const id = graphFiles.find((grsph) => grsph.input === file)?.id;
    acc[file] = id;
    return acc;
  }, {});

  graphFiles.push({
    id: isRoot ? 0 : id,
    fileData,
    input: entryFile,
    imports: importFiles ?? [],
    mappings,
  });

  id++;

  return graphFiles;
};

// Transform code from the file to modules
const createModules = (graph) => {
  let modules = "({";
  graph.forEach((dependency) => {
    // Replace the imports with require
    const replacedCode = dependency.fileData.replace(
      /import\s+([a-zA-Z0-9_$]+)\s+from\s+['"]([^'"]+)['"]/g,
      (match, varName, importPath) => {
        const name = path.join(entryPath, importPath);
        return `require('${name}')`;
      }
    );

    modules += `${dependency.id}: [
        function(require, module, exports) {
            ${replacedCode}
        },
        ${JSON.stringify(dependency.mappings)}
    ],`;
  });
  modules += "})";

  return modules;
};

const createBundle = (modules) => {
  const bundle = `
(function(modules) {
  const cache = {};
  function require(id) {
    if (cache[id]) return cache[id].exports;
    const [fn, mapping] = modules[id];
    const module = { exports: {} };
    function localRequire(name) { return require(mapping[name]); }
    fn(localRequire, module, module.exports);
    cache[id] = module;
    return module.exports;
  }
  require(0);
})(${modules});
`;

  // Create dist directory if it doesn't exists
  if (!fs.existsSync(distDirectory)) {
    fs.mkdirSync(distDirectory);
  }

  // Create bundled jsfile
  fs.writeFileSync(distDirectory + "/output.js", bundle, "utf8");
};

const dependencyGraph = await buildDependencyGraph(
  entryPath + "index.js",
  true
);

const modules = createModules(dependencyGraph);

createBundle(modules);
