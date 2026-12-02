import { useEffect, useState } from "react";
import EmployeeLayout from "./EmployeeLayout";
import ComplaintManager from "../../components/complaints/ComplaintManager";
import { complaintApi, ui, ink, muted } from "../../components/complaints/complaintShared";

export default function ComplaintCommittee() {
  const [member, setMember] = useState(null); // null = loading

  useEffect(() => {
    complaintApi("emp").get("/committee/me")
      .then(({ data }) => setMember(!!data.isMember))
      .catch(() => setMember(false));
  }, []);

  return (
    <EmployeeLayout pageTitle="Complaint Committee">
      <div style={{ ...ui.page, padding: "8px 4px 40px", maxWidth: 1200 }}>
        <div style={{ marginBottom: 14 }}>
          <h4 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: ink }}>Complaint Committee</h4>
          <div style={{ fontSize: 13, color: muted, marginTop: 2 }}>
            Complaints sent to the committee. Open one to review it, update its status or message the reporter.
          </div>
        </div>

        {member === null ? <div style={{ color: muted }}>Loading…</div>
          : member ? <ComplaintManager mode="committee" />
          : <div style={{ ...ui.card, color: muted }}>You are not a member of the Complaint Committee.</div>}
      </div>
    </EmployeeLayout>
  );
}