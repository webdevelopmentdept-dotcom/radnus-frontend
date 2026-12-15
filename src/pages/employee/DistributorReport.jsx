import React from "react";
import EmployeeLayout from "./EmployeeLayout";
import { API, empHeaders } from "../../components/admission/admissionShared";
import { DST_CSS, ReportView } from "../../components/distributor/distributorShared";

export default function DistributorReport() {
  return (
    <EmployeeLayout>
      <div className="dst-root container-fluid px-4 py-4">
        <style>{DST_CSS}</style>
        <h4 style={{ fontWeight: 700, marginBottom: 14 }}>Distributor Enrollment Report</h4>
        <ReportView
          listUrl={`${API}/api/distributor/report`}
          exportUrl={`${API}/api/distributor/report/export`}
          headers={empHeaders}
        />
      </div>
    </EmployeeLayout>
  );
}