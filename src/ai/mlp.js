// Dependency-free multilayer perceptron (fully connected, backprop, SGD).
// Hidden layers use `activation` (tanh | relu | sigmoid); the output layer is sigmoid (0..1).

function seededRandom(seed = 42) {
  let state = seed >>> 0;
  return () => { state = (1664525 * state + 1013904223) >>> 0; return state / 4294967296; };
}

const ACTIVATIONS = {
  sigmoid: { f: x => (x < -45 ? 0 : x > 45 ? 1 : 1 / (1 + Math.exp(-x))), d: y => y * (1 - y) },
  tanh: { f: Math.tanh, d: y => 1 - y * y },
  relu: { f: x => (x > 0 ? x : 0), d: y => (y > 0 ? 1 : 0) },
};

export class MLP {
  constructor(sizes, { seed = 42, activation = 'tanh' } = {}) {
    if (!Array.isArray(sizes) || sizes.length < 2 || sizes.some(n => !Number.isInteger(n) || n < 1)) {
      throw new Error('MLP requires at least input and output layers with positive integer sizes.');
    }
    if (!ACTIVATIONS[activation]) throw new Error(`Unknown activation: ${activation}`);
    this.sizes = sizes; this.activation = activation; this.seed = seed;
    const random = seededRandom(seed);
    this.weights = []; this.biases = [];
    for (let l = 0; l < sizes.length - 1; l += 1) {
      const limit = Math.sqrt(6 / (sizes[l] + sizes[l + 1])); // Xavier/Glorot uniform
      this.weights.push(Array.from({ length: sizes[l] }, () => Array.from({ length: sizes[l + 1] }, () => (random() * 2 - 1) * limit)));
      this.biases.push(new Array(sizes[l + 1]).fill(0));
    }
  }

  #act(layer) { return layer === this.weights.length - 1 ? ACTIVATIONS.sigmoid : ACTIVATIONS[this.activation]; }

  forward(input) {
    if (!Array.isArray(input) || input.length !== this.sizes[0] || input.some(v => !Number.isFinite(Number(v)))) {
      throw new Error(`Invalid MLP input: expected ${this.sizes[0]} finite numbers.`);
    }
    let activation = input.map(Number);
    const activations = [activation];
    for (let l = 0; l < this.weights.length; l += 1) {
      const w = this.weights[l]; const b = this.biases[l]; const { f } = this.#act(l);
      const next = new Array(b.length);
      for (let j = 0; j < next.length; j += 1) {
        let sum = b[j];
        for (let i = 0; i < w.length; i += 1) sum += activation[i] * w[i][j];
        next[j] = f(sum);
      }
      activation = next; activations.push(next);
    }
    return { output: activation, activations };
  }

  predict(input) { return this.forward(input).output; }

  /** One SGD step on a single sample. Returns its squared error. */
  #step({ input, target }, lr) {
    const { activations } = this.forward(input);
    const out = activations[activations.length - 1];
    let delta = out.map((o, k) => (target[k] - o) * this.#act(this.weights.length - 1).d(o));
    let loss = 0; out.forEach((o, k) => { loss += (target[k] - o) ** 2; });
    for (let l = this.weights.length - 1; l >= 0; l -= 1) {
      const prev = activations[l]; const w = this.weights[l];
      const back = new Array(prev.length).fill(0);
      for (let j = 0; j < delta.length; j += 1) {
        for (let i = 0; i < w.length; i += 1) { back[i] += delta[j] * w[i][j]; w[i][j] += lr * delta[j] * prev[i]; }
        this.biases[l][j] += lr * delta[j];
      }
      if (l > 0) { const { d } = this.#act(l - 1); delta = back.map((v, i) => v * d(prev[i])); }
    }
    return loss / out.length;
  }

  /**
   * Train with per-sample SGD, shuffling each epoch and linear learning-rate decay.
   * Returns the model; `this.history` holds the mean training loss per epoch.
   */
  train(dataset, { epochs = 200, learningRate = 0.1, decay = 0.5, shuffleSeed = 7 } = {}) {
    if (!Array.isArray(dataset) || !dataset.length) return this;
    const random = seededRandom(shuffleSeed);
    const order = dataset.map((_, i) => i);
    this.history = [];
    for (let epoch = 0; epoch < epochs; epoch += 1) {
      for (let i = order.length - 1; i > 0; i -= 1) { const j = Math.floor(random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      const lr = learningRate * (1 - decay * (epoch / Math.max(1, epochs - 1)));
      let total = 0;
      for (const idx of order) total += this.#step(dataset[idx], lr);
      this.history.push(total / dataset.length);
    }
    return this;
  }

  toJSON() { return { sizes: this.sizes, activation: this.activation, seed: this.seed, weights: this.weights, biases: this.biases }; }

  static fromJSON(data) {
    const model = new MLP(data.sizes, { seed: data.seed, activation: data.activation });
    model.weights = data.weights; model.biases = data.biases;
    return model;
  }
}
