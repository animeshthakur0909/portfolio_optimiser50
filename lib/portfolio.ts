export function calculateReturns(prices: number[][]): number[][] {
  const returns: number[][] = [];
  for (let i = 0; i < prices.length; i++) {
    const assetReturns = [];
    for (let j = 1; j < prices[i].length; j++) {
      assetReturns.push((prices[i][j] - prices[i][j - 1]) / prices[i][j - 1]);
    }
    returns.push(assetReturns);
  }
  return returns;
}

export function calculateExpectedReturns(returns: number[][]): number[] {
  return returns.map(assetReturns => {
    const mean = assetReturns.reduce((a, b) => a + b, 0) / assetReturns.length;
    return mean * 252;
  });
}

export function calculateCovarianceMatrix(returns: number[][]): number[][] {
  const numAssets = returns.length;
  const numDays = returns[0].length;
  const means = returns.map(assetReturns => assetReturns.reduce((a, b) => a + b, 0) / numDays);
  
  const covMatrix: number[][] = Array(numAssets).fill(0).map(() => Array(numAssets).fill(0));
  
  for (let i = 0; i < numAssets; i++) {
    for (let j = 0; j < numAssets; j++) {
      let sum = 0;
      for (let k = 0; k < numDays; k++) {
        sum += (returns[i][k] - means[i]) * (returns[j][k] - means[j]);
      }
      covMatrix[i][j] = (sum / (numDays - 1)) * 252;
    }
  }
  return covMatrix;
}

export function simulatePortfolios(
  expectedReturns: number[],
  covMatrix: number[][],
  numSimulations: number = 10000,
  riskFreeRate: number = 0.02
) {
  const numAssets = expectedReturns.length;
  let maxSharpeRatio = -Infinity;
  let bestWeights: number[] = [];
  let bestReturn = 0;
  let bestVol = 0;

  for (let i = 0; i < numSimulations; i++) {
    let weights = Array(numAssets).fill(0).map(() => Math.random());
    const sum = weights.reduce((a, b) => a + b, 0);
    weights = weights.map(w => w / sum);

    const portReturn = weights.reduce((sum, w, idx) => sum + w * expectedReturns[idx], 0);

    let portVariance = 0;
    for (let j = 0; j < numAssets; j++) {
      for (let k = 0; k < numAssets; k++) {
        portVariance += weights[j] * weights[k] * covMatrix[j][k];
      }
    }
    const portVol = Math.sqrt(portVariance);
    const sharpeRatio = (portReturn - riskFreeRate) / portVol;

    if (sharpeRatio > maxSharpeRatio) {
      maxSharpeRatio = sharpeRatio;
      bestWeights = weights;
      bestReturn = portReturn;
      bestVol = portVol;
    }
  }

  return {
    weights: bestWeights,
    expectedReturn: bestReturn,
    volatility: bestVol,
    sharpeRatio: maxSharpeRatio
  };
}

export function calculateVaR(returns: number[][], weights: number[], confidenceLevel: number = 0.95): number {
  if (returns.length === 0 || returns[0].length === 0) return 0;
  const numDays = returns[0].length;
  const portReturns = [];
  
  for (let i = 0; i < numDays; i++) {
    let dailyReturn = 0;
    for (let j = 0; j < weights.length; j++) {
      dailyReturn += weights[j] * returns[j][i];
    }
    portReturns.push(dailyReturn);
  }
  
  portReturns.sort((a, b) => a - b);
  const index = Math.floor((1 - confidenceLevel) * numDays);
  return portReturns[index];
}
