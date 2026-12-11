import React from "react";
import StudentComponentMarksView from "./StudentComponentMarksView";

export default function StudentIA3Page() {
  return (
    <StudentComponentMarksView
      title="IA3 Marks"
      subtitle="Internal Assessment 3 marks across your enrolled courses"
      fieldKey="IA3_Marks"
      maxKey="IA3_Max"
    />
  );
}
