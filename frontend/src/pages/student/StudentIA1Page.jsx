import React from "react";
import StudentComponentMarksView from "./StudentComponentMarksView";

export default function StudentIA1Page() {
  return (
    <StudentComponentMarksView
      title="IA1 Marks"
      subtitle="Internal Assessment 1 marks across your enrolled courses"
      fieldKey="IA1_Marks"
      maxKey="IA1_Max"
    />
  );
}
