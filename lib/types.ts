export type Student = {
  id: string;
  name: string;
  student_number: string;
  department: string;
  qr_token: string;
  active: boolean;
  created_at: string;
};

export type Visit = {
  id: string;
  student_id: string;
  student_name: string;
  student_number: string;
  department: string;
  device_id: string;
  entered_at: string;
  exited_at: string | null;
  status: "inside" | "completed";
  created_at: string;
  updated_at: string;
};

export type DoorCommand = {
  id: string;
  action: "unlock";
  request_id: string;
  device_id: string;
  requested_at: string;
};
