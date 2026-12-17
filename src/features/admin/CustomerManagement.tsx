
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus } from "lucide-react";
import type { Customer } from "@/hooks/useCustomerManagement";

interface CustomerManagementProps {
  customers: Customer[];
  customersLoading: boolean;
  customerForm: { name: string };
  setCustomerForm: (form: { name: string }) => void;
  onAddCustomer: (e: React.FormEvent) => void;
  isAdding: boolean;
}

export function CustomerManagement({
  customers,
  customersLoading,
  customerForm,
  setCustomerForm,
  onAddCustomer,
  isAdding
}: CustomerManagementProps) {
  return (
    <div className="grid min-h-0 grid-cols-1 items-stretch gap-6 lg:h-[calc(85vh-18rem)] lg:grid-cols-2">
      <Card className="min-h-0">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plus className="w-5 h-5" />
            Add New Customer
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onAddCustomer} className="space-y-4">
            <div>
              <Label htmlFor="customerName">Customer Name</Label>
              <Input
                id="customerName"
                value={customerForm.name}
                onChange={(e) => setCustomerForm({ name: e.target.value })}
                placeholder="Enter customer name"
                required
              />
            </div>
            <Button 
              type="submit" 
              className="w-full"
              disabled={isAdding}
            >
              {isAdding ? "Adding..." : "Add Customer"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="flex min-h-0 flex-col overflow-hidden">
        <CardHeader>
          <CardTitle>Existing Customers</CardTitle>
        </CardHeader>
        <CardContent className="min-h-0 flex-1 overflow-y-auto">
          {customersLoading ? (
            <p>Loading customers...</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {customers.map((customer) => (
                  <TableRow key={customer.id}>
                    <TableCell className="font-medium">{customer.name}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
