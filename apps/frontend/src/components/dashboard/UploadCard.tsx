"use client";

import { useCallback, useState } from "react";
import { UploadCloud, Loader2 } from "lucide-react";
import { useUploadRepository } from "@/hooks/api-hooks";
import { Card } from "@/components/ui/card";

export function UploadCard() {
  const [isDragging, setIsDragging] = useState(false);
  const { mutate: uploadRepo, isPending } = useUploadRepository();

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const onDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      console.log('file selected (drop):', file?.name);
      if (file && file.name.endsWith('.zip')) {
        console.log('mutation started (drop)');
        uploadRepo(file);
      } else {
        alert('Please upload a ZIP file');
      }
    },
    [uploadRepo]
  );

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    console.log('file selected (input):', file?.name);
    if (file && file.name.endsWith('.zip')) {
      console.log('mutation started (input)');
      uploadRepo(file);
    } else if (file) {
      alert('Please upload a ZIP file');
    }
    e.target.value = ''; // Reset the input so the same file can be selected again
  };

  return (
    <Card
      className={`relative flex flex-col items-center justify-center p-12 text-center border-2 border-dashed transition-all duration-200 bg-white/5 backdrop-blur-sm 
        ${isDragging ? "border-indigo-500 bg-indigo-500/10" : "border-white/10 hover:border-white/20"}
      `}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      <input
        type="file"
        accept=".zip"
        onChange={onFileChange}
        className="absolute inset-0 cursor-pointer opacity-0"
        disabled={isPending}
      />
      <div className="flex flex-col items-center gap-4">
        <div className="rounded-full bg-white/5 p-4 text-zinc-400">
          {isPending ? <Loader2 className="h-8 w-8 animate-spin text-indigo-400" /> : <UploadCloud className="h-8 w-8" />}
        </div>
        <div>
          <h3 className="text-lg font-medium text-zinc-200">
            {isPending ? "Uploading Repository..." : "Upload Repository ZIP"}
          </h3>
          <p className="mt-1 text-sm text-zinc-500">
            Drag and drop your .zip file here, or click to browse.
          </p>
        </div>
      </div>
    </Card>
  );
}
