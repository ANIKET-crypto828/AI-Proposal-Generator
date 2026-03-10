import { useState } from 'react';
import { Building2, DollarSign, FileText } from 'lucide-react';

interface ProposalFormProps {
  onSubmit: (data: {
    clientName: string;
    budgetLimit: number;
    requirements: string;
  }) => void;
  loading: boolean;
}

export function ProposalForm({ onSubmit, loading }: ProposalFormProps) {
  const [clientName, setClientName] = useState('');
  const [budgetLimit, setBudgetLimit] = useState('');
  const [requirements, setRequirements] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (clientName && budgetLimit) {
      onSubmit({
        clientName,
        budgetLimit: parseFloat(budgetLimit),
        requirements,
      });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
          <Building2 className="w-4 h-4" />
          Client Company Name
        </label>
        <input
          type="text"
          value={clientName}
          onChange={(e) => setClientName(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
          placeholder="Enter client company name"
          required
        />
      </div>

      <div>
        <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
          <DollarSign className="w-4 h-4" />
          Budget Limit (USD)
        </label>
        <input
          type="number"
          value={budgetLimit}
          onChange={(e) => setBudgetLimit(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
          placeholder="Enter maximum budget"
          min="0"
          step="0.01"
          required
        />
      </div>

      <div>
        <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
          <FileText className="w-4 h-4" />
          Requirements & Notes
        </label>
        <textarea
          value={requirements}
          onChange={(e) => setRequirements(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent min-h-[120px]"
          placeholder="Describe client needs, focus areas, or specific requirements (e.g., packaging, energy, materials)"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white font-medium py-3 px-6 rounded-lg transition-colors"
      >
        {loading ? 'Generating Proposal...' : 'Generate AI Proposal'}
      </button>
    </form>
  );
}
