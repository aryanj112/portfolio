type TokenVector = {
  token: string;
  query: [number, number, number, number];
  key: [number, number, number, number];
};

const relatedPairs = new Set(["I|dropped", "my|pencil", "pencil|lead"]);

function isRelatedPair(first: string, second: string) {
  return relatedPairs.has(`${first}|${second}`) || relatedPairs.has(`${second}|${first}`);
}

const tokenVectors: TokenVector[] = [
  { token: "I", query: [1, 0.2, 0, 0], key: [1, 0.2, 0, 0] },
  { token: "dropped", query: [0.1, 1, 0.1, 0], key: [0.1, 1, 0.1, 0] },
  { token: "my", query: [0.9, 0.1, 0, 0], key: [0.9, 0.1, 0, 0] },
  { token: "pencil", query: [0.1, 0.7, 1, 0.2], key: [0.1, 0.7, 1, 0.2] },
  { token: "lead", query: [0.1, 0.5, 0.9, 1], key: [0.1, 0.5, 0.9, 1] },
];

function dotProduct(left: number[], right: number[]) {
  return left.reduce((sum, value, index) => sum + value * right[index], 0);
}

const rawAttentionMatrix = tokenVectors.map(({ query }, queryIndex) =>
  tokenVectors.map(({ key }, keyIndex) => {
    const pairBoost = isRelatedPair(tokenVectors[queryIndex].token, tokenVectors[keyIndex].token) ? 2.2 : 0;
    return Math.exp((dotProduct(query, key) + pairBoost) / Math.sqrt(key.length));
  }),
);

// Symmetric scaling keeps matching query-key pairs equal while making every column sum to one.
let scalingFactors = tokenVectors.map(() => 1);
for (let iteration = 0; iteration < 100; iteration += 1) {
  const rowSums = rawAttentionMatrix.map((row, rowIndex) =>
    scalingFactors[rowIndex] * row.reduce((sum, value, columnIndex) => sum + value * scalingFactors[columnIndex], 0),
  );
  scalingFactors = scalingFactors.map((factor, index) => factor / Math.sqrt(rowSums[index]));
}

const attentionMatrix = rawAttentionMatrix.map((row, rowIndex) =>
  row.map((value, columnIndex) => scalingFactors[rowIndex] * value * scalingFactors[columnIndex]),
);

// Keep the displayed two-decimal values symmetric and make their visible columns add to exactly 1.00.
const displayScores = attentionMatrix.map((row, rowIndex) =>
  row.map((score, columnIndex) => {
    if (rowIndex !== columnIndex) return Number(score.toFixed(2));

    const offDiagonalTotal = attentionMatrix.reduce(
      (sum, otherRow, otherIndex) => (otherIndex === rowIndex ? sum : sum + Number(otherRow[rowIndex].toFixed(2))),
      0,
    );
    return Number((1 - offDiagonalTotal).toFixed(2));
  }),
);

export function CompactTokenAttentionTable() {
  const cellSize = 88;
  const leftGutter = 160;
  const topGutter = 98;
  const gridSize = tokenVectors.length * cellSize;
  const width = leftGutter + gridSize + 18;
  const height = topGutter + gridSize + 32;

  return (
    <div style={{ margin: "22px 0 30px" }}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        aria-label="Five-token attention table showing scaled query-key dot products"
        role="img"
        style={{ display: "block", height: "auto", width: "100%" }}
      >
        <title>Query-key attention scores</title>
        <desc>
          Query vectors run across the top and key vectors run down the side. Each bubble shows the softmax attention weight from
          the scaled dot product of that query and key pair.
        </desc>
        <rect x="0" y="0" width={width} height={height - 14} rx="10" fill="rgba(255, 251, 244, 0.66)" stroke="var(--rule)" />
        {tokenVectors.map((token, index) => {
          const x = leftGutter + index * cellSize + cellSize / 2;

          return (
            <g key={`query-${token.token}`} transform={`translate(${x} ${topGutter - 8})`}>
              <rect x={-(cellSize - 4) / 2} y="-74" width={cellSize - 4} height="66" rx="6" fill="rgba(255, 251, 244, 0.9)" stroke="var(--rule)" />
              <text x="0" y="-51" textAnchor="middle" fill="#251f18" fontSize="10" fontWeight="700" style={{ fontFamily: "inherit" }}>
                {token.token}
              </text>
              <text x="0" y="-29" textAnchor="middle" fill="#251f18" fontSize="9" fontWeight="600" style={{ fontFamily: "inherit" }}>
                e<tspan baselineShift="sub" fontSize="7">{index + 1}</tspan> × W<tspan baselineShift="sub" fontSize="7">Q</tspan> = Q<tspan baselineShift="sub" fontSize="7">{index + 1}</tspan>
              </text>
              <line x1="0" y1="-8" x2="0" y2="0" stroke="rgba(37, 31, 24, 0.48)" strokeWidth="1.5" />
            </g>
          );
        })}

        {tokenVectors.map((token, index) => {
          const y = topGutter + index * cellSize + cellSize / 2;

          return (
            <g key={`key-${token.token}`}>
              <rect x="8" y={y - 25} width="136" height="50" rx="6" fill="rgba(255, 251, 244, 0.9)" stroke="var(--rule)" />
              <text x="76" y={y - 5} textAnchor="middle" fill="#251f18" fontSize="10" fontWeight="700" style={{ fontFamily: "inherit" }}>
                {token.token}
              </text>
              <text x="76" y={y + 13} textAnchor="middle" fill="#347d74" fontSize="9" fontWeight="600" style={{ fontFamily: "inherit" }}>
                W<tspan baselineShift="sub" fontSize="7">K</tspan> e<tspan baselineShift="sub" fontSize="7">{index + 1}</tspan> = K<tspan baselineShift="sub" fontSize="7">{index + 1}</tspan>
              </text>
              <line x1="148" y1={y} x2={leftGutter - 8} y2={y} stroke="rgba(37, 31, 24, 0.48)" strokeWidth="1.5" />
            </g>
          );
        })}

        {tokenVectors.map((_, index) => {
          const offset = leftGutter + index * cellSize;

          return (
            <g key={`grid-${index}`}>
              <line x1={offset} y1={topGutter} x2={offset} y2={topGutter + gridSize} stroke="rgba(74, 59, 43, 0.14)" />
              <line x1={leftGutter} y1={topGutter + index * cellSize} x2={leftGutter + gridSize} y2={topGutter + index * cellSize} stroke="rgba(74, 59, 43, 0.14)" />
            </g>
          );
        })}
        <line x1={leftGutter + gridSize} y1={topGutter} x2={leftGutter + gridSize} y2={topGutter + gridSize} stroke="rgba(74, 59, 43, 0.14)" />
        <line x1={leftGutter} y1={topGutter + gridSize} x2={leftGutter + gridSize} y2={topGutter + gridSize} stroke="rgba(74, 59, 43, 0.14)" />
        <rect
          x={leftGutter + 3 * cellSize + 3}
          y={topGutter + 3}
          width={cellSize - 6}
          height={gridSize - 6}
          rx="6"
          fill="rgba(50, 133, 83, 0.08)"
          stroke="rgba(50, 133, 83, 0.58)"
          strokeWidth="1.5"
          pointerEvents="none"
        />

        {tokenVectors.map((keyToken, rowIndex) =>
          tokenVectors.map((queryToken, columnIndex) => {
            const score = displayScores[rowIndex][columnIndex];
            const radius = Math.min(5 + Math.sqrt(score) * 25, cellSize / 2 - 6);
            const x = leftGutter + columnIndex * cellSize + cellSize / 2;
            const y = topGutter + rowIndex * cellSize + cellSize / 2;
            const highlighted = isRelatedPair(keyToken.token, queryToken.token);

            return (
              <g key={`${keyToken.token}-${queryToken.token}`}>
                <circle cx={x} cy={y} r={radius} fill={highlighted ? "rgba(50, 133, 83, 0.6)" : "rgba(37, 31, 24, 0.2)"} />
                <text x={x} y={y + 3} textAnchor="middle" fill="#251f18" fontSize="9" fontWeight="700" style={{ fontFamily: "inherit" }}>
                  {score.toFixed(2)}
                </text>
              </g>
            );
          }),
        )}
      </svg>
      <i style={{ display: "block" }}>
        attention = softmax(Q · K / √dₖ)
        <br />
        rows: keys K • columns: queries Q
        <br />
        green pairs share a feature, so their Q · K score is higher
        <br />
        mirrored query-key pairs have the same score in this toy example
        <br />
        each complete query column is normalized to add up to 1.00
      </i>
    </div>
  );
}
