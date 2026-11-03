import React from 'react';
import { 
  FileText, Download, Printer, Table as TableIcon, 
  Trash2, Utensils 
} from 'lucide-react';
import { 
  PageHeader, Card, CardHeader, CardTitle, CardDescription, 
  CardContent, Button 
} from '../components/ui';

export const ReportsPage: React.FC = () => {
  const reportsList = [
    {
      id: 'stock',
      title: 'Current Master Stock & Valuation Ledger',
      desc: 'Complete inventory ledger with item categories, usable vs expired quantities, cost valuation, and storage bay mapping.',
      icon: TableIcon,
      csvUrl: 'http://127.0.0.1:8000/api/v1/reports/stock/csv',
      printUrl: 'http://127.0.0.1:8000/api/v1/reports/print-view?report_type=stock',
    },
    {
      id: 'wastage',
      title: 'Food Wastage & Spoilage Audit Log',
      desc: 'Audit report of all discarded food items categorized by root cause (expired, spoiled, over-prepared), quantity, and monetary loss.',
      icon: Trash2,
      csvUrl: 'http://127.0.0.1:8000/api/v1/reports/wastage/csv?days=60',
      printUrl: 'http://127.0.0.1:8000/api/v1/reports/print-view?report_type=stock',
    },
    {
      id: 'consumption',
      title: 'Dining Consumption & Headcount Ledger',
      desc: 'Detailed log of ingredients issued per meal service (Breakfast, Lunch, Snacks, Dinner) with diner headcounts and batch references.',
      icon: Utensils,
      csvUrl: 'http://127.0.0.1:8000/api/v1/reports/consumption/csv?days=30',
      printUrl: 'http://127.0.0.1:8000/api/v1/reports/print-view?report_type=stock',
    },
    {
      id: 'inventory_master',
      title: 'Full Catalog Master Specification',
      desc: 'Master items catalog with reorder levels, safety stocks, lead times, and preferred suppliers for bulk ERP and procurement integration.',
      icon: FileText,
      csvUrl: 'http://127.0.0.1:8000/api/v1/items/export/csv',
      printUrl: 'http://127.0.0.1:8000/api/v1/reports/print-view?report_type=stock',
    }
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Reports & Data Export"
        description="Download institutional dining audits in CSV or launch printable records for physical compliance filing"
      />

      {/* Reports Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {reportsList.map((rep) => {
          const Icon = rep.icon;
          return (
            <Card key={rep.id} className="flex flex-col justify-between">
              <CardHeader className="pb-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-lg bg-neutral-100 border border-neutral-200/80 flex items-center justify-center text-neutral-700 flex-shrink-0 mt-0.5">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <CardTitle className="text-sm font-semibold">{rep.title}</CardTitle>
                    <CardDescription className="mt-1 leading-relaxed text-xs text-neutral-600">
                      {rep.desc}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-3 flex items-center justify-end gap-2.5 border-t border-neutral-100 bg-neutral-50/40 rounded-b-xl">
                <Button
                  variant="outline"
                  size="sm"
                  icon={<Printer className="w-3.5 h-3.5" />}
                  onClick={() => window.open(rep.printUrl, '_blank')}
                >
                  Print View
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={<Download className="w-3.5 h-3.5" />}
                  onClick={() => window.open(rep.csvUrl, '_blank')}
                >
                  Download CSV
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};
