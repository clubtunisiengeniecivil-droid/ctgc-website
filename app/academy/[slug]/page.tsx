
import AcademyCourseClient from "./academy-course-client";

export const instant = false;

type PageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export default async function AcademyCoursePage({ params }: PageProps) {
  const { slug } = await params;

  return <AcademyCourseClient slug={slug} />;
}

