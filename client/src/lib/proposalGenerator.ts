import { supabase, SustainableProduct, ProductMixItem } from './supabase';

export interface ProposalInput {
  clientName: string;
  budgetLimit: number;
  requirements: string;
  focusAreas?: string[];
}

export interface GeneratedProposal {
  productMix: ProductMixItem[];
  totalCost: number;
  totalCarbonReduction: number;
  impactSummary: string;
  budgetUtilization: number;
}

export async function generateProposal(input: ProposalInput): Promise<GeneratedProposal> {
  const { data: products, error } = await supabase
    .from('sustainable_products')
    .select('*')
    .order('sustainability_score', { ascending: false });

  if (error || !products) {
    throw new Error('Failed to fetch products');
  }

  const productMix = optimizeProductMix(products, input.budgetLimit, input.requirements);

  const totalCost = productMix.reduce((sum, item) => sum + item.total_price, 0);
  const totalCarbonReduction = productMix.reduce((sum, item) => sum + item.total_carbon_reduction, 0);
  const budgetUtilization = (totalCost / input.budgetLimit) * 100;

  const impactSummary = generateImpactSummary(
    input.clientName,
    productMix,
    totalCost,
    totalCarbonReduction,
    budgetUtilization
  );

  return {
    productMix,
    totalCost,
    totalCarbonReduction,
    impactSummary,
    budgetUtilization,
  };
}

function optimizeProductMix(
  products: SustainableProduct[],
  budget: number,
  requirements: string
): ProductMixItem[] {
  const mix: ProductMixItem[] = [];
  let remainingBudget = budget;

  const reqLower = requirements.toLowerCase();
  const categories = new Set<string>();

  products.forEach(p => {
    if (reqLower.includes(p.category.toLowerCase()) ||
        reqLower.includes(p.name.toLowerCase())) {
      categories.add(p.category);
    }
  });

  if (categories.size === 0) {
    categories.add('packaging');
    categories.add('energy');
    categories.add('materials');
  }

  const targetCategories = Array.from(categories);
  const budgetPerCategory = remainingBudget / Math.max(targetCategories.length, 3);

  targetCategories.forEach(category => {
    const categoryProducts = products.filter(p => p.category === category);
    let categoryBudget = budgetPerCategory;

    categoryProducts.forEach(product => {
      if (categoryBudget > product.unit_price) {
        const maxQuantity = Math.floor(categoryBudget / product.unit_price);
        const quantity = Math.min(maxQuantity, getRecommendedQuantity(product));

        if (quantity > 0) {
          const totalPrice = quantity * product.unit_price;
          mix.push({
            product_id: product.id,
            product_name: product.name,
            quantity,
            unit_price: product.unit_price,
            unit_type: product.unit_type,
            total_price: totalPrice,
            carbon_reduction: product.carbon_reduction,
            total_carbon_reduction: quantity * product.carbon_reduction,
          });
          categoryBudget -= totalPrice;
        }
      }
    });
  });

  return mix.sort((a, b) => b.total_carbon_reduction - a.total_carbon_reduction);
}

function getRecommendedQuantity(product: SustainableProduct): number {
  if (product.category === 'packaging') return 500;
  if (product.category === 'energy' && product.unit_price > 1000) return 2;
  if (product.category === 'materials') return 5;
  if (product.category === 'waste') return 1;
  if (product.category === 'supplies') return 12;
  return 10;
}

function generateImpactSummary(
  clientName: string,
  productMix: ProductMixItem[],
  totalCost: number,
  totalCarbonReduction: number,
  budgetUtilization: number
): string {
  const categories = new Set(productMix.map(item => {
    const category = item.product_name.toLowerCase();
    if (category.includes('packaging')) return 'sustainable packaging';
    if (category.includes('solar') || category.includes('led')) return 'renewable energy';
    if (category.includes('recycled') || category.includes('bamboo')) return 'eco-friendly materials';
    if (category.includes('cleaning')) return 'green supplies';
    if (category.includes('compost')) return 'waste reduction';
    if (category.includes('water')) return 'water conservation';
    return 'sustainability';
  }));

  const treesEquivalent = Math.round(totalCarbonReduction / 21);
  const carsOffRoad = Math.round(totalCarbonReduction / 4600);

  return `This comprehensive sustainability proposal for ${clientName} delivers significant environmental impact through strategic investment in ${Array.from(categories).join(', ')}.

With a total investment of $${totalCost.toFixed(2)} (${budgetUtilization.toFixed(1)}% of allocated budget), this solution will reduce carbon emissions by ${totalCarbonReduction.toFixed(0)} kg CO₂ annually.

Environmental Impact:
• Equivalent to planting ${treesEquivalent} trees
• Comparable to removing ${carsOffRoad} cars from the road for one year
• Demonstrates corporate commitment to UN Sustainable Development Goals

The proposed product mix balances cost-efficiency with maximum environmental impact, positioning ${clientName} as an industry leader in sustainable business practices.`;
}

export async function saveProposal(
  input: ProposalInput,
  generated: GeneratedProposal
): Promise<string> {
  const { data, error } = await supabase
    .from('proposals')
    .insert({
      user_id: null,
      client_name: input.clientName,
      budget_limit: input.budgetLimit,
      requirements: input.requirements,
      product_mix: generated.productMix,
      total_cost: generated.totalCost,
      total_carbon_reduction: generated.totalCarbonReduction,
      impact_summary: generated.impactSummary,
    })
    .select('id')
    .maybeSingle();

  if (error || !data) {
    throw new Error('Failed to save proposal');
  }

  return data.id;
}
