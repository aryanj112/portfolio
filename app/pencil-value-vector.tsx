import { InlineMath } from "react-katex";

export function PencilValueVector() {
  const terms = [
    { token: "I", weight: "0.09", vector: String.raw`\begin{bmatrix}0.20\\0.80\\0.10\\0.40\end{bmatrix}` },
    { token: "dropped", weight: "0.12", vector: String.raw`\begin{bmatrix}0.70\\0.10\\0.60\\0.30\end{bmatrix}` },
    { token: "my", weight: "0.29", vector: String.raw`\begin{bmatrix}0.30\\0.20\\0.90\\0.10\end{bmatrix}` },
    { token: "pencil", weight: "0.10", vector: String.raw`\begin{bmatrix}0.80\\0.40\\0.70\\0.20\end{bmatrix}` },
    { token: "lead", weight: "0.40", vector: String.raw`\begin{bmatrix}0.60\\0.90\\0.50\\1.00\end{bmatrix}` },
  ];

  const result = String.raw`\begin{bmatrix}0.509\\0.542\\0.612\\0.521\end{bmatrix}`;

  const equation = `${terms
    .map((term) => String.raw`\overset{\text{${term.token}}}{${term.weight}${term.vector}}`)
    .join(" + ")} = ${result} = ${String.raw`\mathbf{Z}_{\text{pencil}}`}`;

  return (
    <div style={{ margin: "18px 0 28px", maxWidth: "100%", textAlign: "center", whiteSpace: "nowrap", fontSize: "0.68rem" }}>
      <InlineMath math={equation} />
    </div>
  );
}
