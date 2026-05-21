import "dotenv/config";
import { createOfficer } from "./services/officer.service";

async function testCreate() {
  try {
    const data = {
      idNo: "AUD-2025-011",
      lastName: "Test",
      firstName: "Test",
      middleName: "",
      contactNo: "",
      dateOfBirth: "",
      civilStatus: "",
      address: "",
      spouse: "",
      status: "ACTIVE",
      inactiveReason: "",
      inactiveDate: "",
      positionId: "12",
      committeeId: "1",
      branchId: "1",
      role: "",
      termStart: "2024-01-01",
      termEnd: ""
    };
    const res = await createOfficer(data);
    console.log("Success:", res);
  } catch (err) {
    console.error("Error inside createOfficer:");
    console.error(err);
  }
}

testCreate();
