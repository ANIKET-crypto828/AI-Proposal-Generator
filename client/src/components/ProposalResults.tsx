import { Download, Package, Leaf, TrendingUp } from 'lucide-react';
import { GeneratedProposal } from '../lib/proposalGenerator';

interface ProposalResultsProps {
  clientName: string;
  budgetLimit: number;
  requirements: string;
  proposal: GeneratedProposal;
  onExportJSON: () => void;
  onNewProposal: () => void;
}

export function ProposalResults({
  clientName,
  budgetLimit,
  requirements,
  proposal,
  onExportJSON,
  onNewProposal,
}: ProposalResultsProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">Proposal for {clientName}</h2>
        <div className="flex gap-3">
          <button
            onClick={onExportJSON}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
          >
            <Download className="w-4 h-4" />
            Export JSON
          </button>
          <button
            onClick={onNewProposal}
            className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors"
          >
            New Proposal
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg p-6 text-white">
          <div className="flex items-center gap-2 mb-2">
            <Package className="w-5 h-5" />
            <span className="text-sm font-medium opacity-90">Total Cost</span>
          </div>
          <div className="text-3xl font-bold">${proposal.totalCost.toFixed(2)}</div>
          <div className="text-sm opacity-90 mt-1">
            of ${budgetLimit.toFixed(2)} budget ({proposal.budgetUtilization.toFixed(1)}%)
          </div>
        </div>

        <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-lg p-6 text-white">
          <div className="flex items-center gap-2 mb-2">
            <Leaf className="w-5 h-5" />
            <span className="text-sm font-medium opacity-90">Carbon Reduction</span>
          </div>
          <div className="text-3xl font-bold">{proposal.totalCarbonReduction.toFixed(0)} kg</div>
          <div className="text-sm opacity-90 mt-1">CO₂ per year</div>
        </div>

        <div className="bg-gradient-to-br from-teal-500 to-teal-600 rounded-lg p-6 text-white">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-5 h-5" />
            <span className="text-sm font-medium opacity-90">Products Selected</span>
          </div>
          <div className="text-3xl font-bold">{proposal.productMix.length}</div>
          <div className="text-sm opacity-90 mt-1">Sustainable items</div>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Suggested Product Mix</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Product</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Quantity</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Unit Price</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Total</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">CO₂ Reduction</th>
              </tr>
            </thead>
            <tbody>
              {proposal.productMix.map((item, index) => (
                <tr key={index} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-4 text-sm text-gray-900">{item.product_name}</td>
                  <td className="py-3 px-4 text-sm text-gray-600 text-right">
                    {item.quantity} {item.unit_type}
                  </td>
                  <td className="py-3 px-4 text-sm text-gray-600 text-right">
                    ${item.unit_price.toFixed(2)}
                  </td>
                  <td className="py-3 px-4 text-sm font-medium text-gray-900 text-right">
                    ${item.total_price.toFixed(2)}
                  </td>
                  <td className="py-3 px-4 text-sm text-green-600 text-right">
                    {item.total_carbon_reduction.toFixed(0)} kg
                  </td>
                </tr>
              ))}
              <tr className="bg-gray-50 font-semibold">
                <td colSpan={3} className="py-3 px-4 text-sm text-gray-900">Total</td>
                <td className="py-3 px-4 text-sm text-gray-900 text-right">
                  ${proposal.totalCost.toFixed(2)}
                </td>
                <td className="py-3 px-4 text-sm text-green-600 text-right">
                  {proposal.totalCarbonReduction.toFixed(0)} kg
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-gradient-to-br from-blue-50 to-green-50 rounded-lg border border-blue-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
          <Leaf className="w-5 h-5 text-green-600" />
          Impact Positioning Summary
        </h3>
        <div className="prose prose-sm max-w-none text-gray-700 whitespace-pre-line">
          {proposal.impactSummary}
        </div>
      </div>

      {requirements && (
        <div className="bg-gray-50 rounded-lg border border-gray-200 p-6">
          <h3 className="text-sm font-semibold text-gray-700 mb-2">Client Requirements</h3>
          <p className="text-sm text-gray-600">{requirements}</p>
        </div>
      )}
    </div>
  );
}
