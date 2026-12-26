import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ComponentType } from "react";
import { Buttons } from "@/components/practice/buttons";
import { Dialogs } from "@/components/practice/dialogs";
import { DragAndDrop } from "@/components/practice/drag-and-drop";
import { Files } from "@/components/practice/files";
import { Forms } from "@/components/practice/forms";
import { Frames } from "@/components/practice/frames";
import { Tables } from "@/components/practice/tables";
import { TOPICS, type TopicSlug } from "@/components/practice/topics";
import { Waiting } from "@/components/practice/waiting";

const PAGES: Record<TopicSlug, ComponentType> = {
  forms: Forms,
  buttons: Buttons,
  dialogs: Dialogs,
  tables: Tables,
  "drag-and-drop": DragAndDrop,
  waiting: Waiting,
  frames: Frames,
  files: Files,
};

type Props = { params: Promise<{ topic: string }> };
const find = async (params: Props["params"]) => {
  const { topic } = await params;
  return TOPICS.find(({ slug }) => slug === topic);
};

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => ({ title: (await find(params))?.title });

export default async function TopicPage({ params }: Props) {
  const topic = await find(params);
  if (!topic) notFound();
  const Exercises = PAGES[topic.slug];
  return (
    <>
      <h1>{topic.title}</h1>
      <Exercises />
    </>
  );
}
