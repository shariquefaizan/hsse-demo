import React, { useState } from "react";
import Swal from "sweetalert2";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:4000";

export default function UploadForm() {
    const [file, setFile] = useState(null);
    const [title, setTitle] = useState("");
    const [category, setCategory] = useState("");
    const [metadata, setMetadata] = useState("{}");
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState("");

    const showToast = (icon, title) => {
        Swal.fire({
            toast: true,
            position: "top-end",
            icon,
            title,
            showConfirmButton: false,
            timer: 2000,
            timerProgressBar: true,
        });
    };

    async function handleSubmit(e) {
        e.preventDefault();
        if (!title || !category || !file) {
            Swal.fire({
                icon: "warning",
                title: "Missing Required Fields",
                text: "Please fill all required fields (Title, Category, and File).",
                confirmButtonColor: "#3085d6",
            });
            return;
        }

        setError("");
        setLoading(true);
        setResult(null);

        try {
            try {
                JSON.parse(metadata);
            } catch {
                throw new Error("Invalid JSON in metadata field");
            }

            const form = new FormData();
            form.append("file", file);
            form.append("title", title);
            form.append("category", category);
            form.append("metadata", metadata);

            const token = localStorage.getItem("token");
            const res = await fetch(`${API_BASE}/api/upload`, {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${token}`
                },
                body: form,
            });

            const data = await res.json();
            if (!data.success) throw new Error(data.message || "Error uploading");

            setResult(data);
            showToast("success", "Document uploaded successfully!");
            window.dispatchEvent(new Event("documentUploaded"));
        } catch (err) {
            setError(err.message);
            showToast("error", err.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <form
            onSubmit={handleSubmit}
            className="space-y-5 bg-white p-6 rounded-lg shadow border border-gray-100"
        >
            <h2 className="text-xl font-semibold text-gray-800 border-b pb-2">
                Upload Document
            </h2>

            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                    Title *
                </label>
                <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full border rounded p-2 focus:ring focus:ring-blue-200"
                    placeholder="e.g., Safety Inspection Report"
                />
            </div>

            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                    Category *
                </label>
                <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full border rounded p-2 focus:ring focus:ring-blue-200"
                >
                    <option value="">Select Category</option>
                    <option value="safety">Safety</option>
                    <option value="environment">Environment</option>
                    <option value="social">Social</option>
                    <option value="incident">Incident</option>
                </select>
            </div>

            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                    File *
                </label>
                <input
                    type="file"
                    onChange={(e) => setFile(e.target.files[0])}
                    className="block w-full text-sm text-gray-700 border rounded p-2 file:mr-3 file:py-2 file:px-4 file:rounded-md file:border-0 file:font-semibold file:bg-blue-600 file:text-white hover:file:bg-blue-700"
                />
            </div>

            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                    Metadata (JSON)
                </label>
                <textarea
                    value={metadata}
                    onChange={(e) => setMetadata(e.target.value)}
                    className="w-full border rounded p-2 h-24 focus:ring focus:ring-blue-200"
                />
            </div>

            <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition"
            >
                {loading ? "Uploading..." : "Upload"}
            </button>

            {error && <p className="text-red-600 text-sm">{error}</p>}

            {result && (
                <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded">
                    <h3 className="font-semibold text-green-700 mb-1">
                        Upload Successful
                    </h3>
                    <p>
                        <b>Title:</b> {result.document.title}
                    </p>
                    <p>
                        <b>Category:</b> {result.document.category}
                    </p>
                    <a
                        href={result.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 hover:underline"
                    >
                        View File
                    </a>
                </div>
            )}
        </form>
    );
}
