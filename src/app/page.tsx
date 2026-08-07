import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-24 bg-background">
      <div className="z-10 max-w-5xl w-full items-center justify-center font-mono text-sm flex flex-col gap-8">
        <h1 className="text-4xl font-bold tracking-tight text-foreground">HRM Platform</h1>
        <p className="text-lg text-muted-foreground text-center max-w-2xl">
          Welcome to the new Clean Architecture HRM platform. 
          Please select a role to view the respective dashboard prototypes.
        </p>
        <div className="flex gap-4">
          <Button render={<Link href="/admin/dashboard" />} size="lg">
            Admin Dashboard
          </Button>
          <Button render={<Link href="/dashboard" />} variant="outline" size="lg">
            Employee Dashboard
          </Button>
        </div>
      </div>
    </div>
  );
}
