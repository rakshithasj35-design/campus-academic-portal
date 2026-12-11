import React from "react";
import StudentComponentMarksView from "./StudentComponentMarksView";

export default function StudentAssignmentPage() {
  return (
    <StudentComponentMarksView
      title="Assignment Marks"
      subtitle="Course-wise Assignment marks across your enrolled courses"
      fieldKey="Assignment_Marks"
      maxKey="Assignment_Max"
    />
  );
}
