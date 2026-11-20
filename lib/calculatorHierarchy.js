export const HIERARCHY_TIER_STYLE = {
  1: { bg: "#F0F9F6", border: "#0E7C69", text: "#0A5C4D", badge: "#0E7C69" },
  2: { bg: "#EEF6FF", border: "#1A4F7A", text: "#0C447C", badge: "#1A4F7A" },
  3: { bg: "#FFF8EC", border: "#C47E17", text: "#8A5600", badge: "#C47E17" },
  4: { bg: "#FEF2F0", border: "#B33A2A", text: "#B33A2A", badge: "#B33A2A" },
};

export function getHierarchyTier(result) {
  const { realWageP50: p, effectiveMinWage: m } = result.wages;
  const dwi = result.dwi.monthly;
  const basket = result.costBasket.totalWithBuffer;
  if (m >= basket && p >= m) return 2;
  if (m >= basket && p < m) return 4;
  if (p >= dwi) return 1;
  if (p < basket && p < m) return 4;
  return 3;
}