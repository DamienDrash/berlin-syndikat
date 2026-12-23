// Stufenlicht für Figuren und Fahrzeuge: Helligkeit springt in festen Stufen wie bei
// handgesetzten Farbtönen. Logarithmisch gestuft, damit es tags und nachts gleich wirkt.
export function cellShade(shader, steps = 1.7) {
  shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
    {
      vec3 cellW = vec3(0.299, 0.587, 0.114);
      float cellL = max(1e-4, dot(outgoingLight, cellW) / max(1e-4, dot(diffuseColor.rgb, cellW)));
      outgoingLight *= exp2((floor(log2(cellL) * ${steps.toFixed(2)}) + 0.5) / ${steps.toFixed(2)}) / cellL;
    }
    #include <opaque_fragment>`);
}
