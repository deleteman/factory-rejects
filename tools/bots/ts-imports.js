import { registerHooks } from 'node:module';

// Node corre TypeScript solo, pero pide la extensión en cada import, y el núcleo no la lleva.
registerHooks({
  resolve(specifier, context, nextResolve) {
    const bare = specifier.startsWith('.') && !/\.\w+$/.test(specifier);
    return nextResolve(bare ? `${specifier}.ts` : specifier, context);
  },
});
