import ImagePreview from './ImagePreview'
import { AlertCircle } from 'lucide-react'

/**
 * ImagePreview Component Examples
 *
 * Demonstrates various usage patterns for the ImagePreview component
 */

export default function ImagePreviewExamples() {
  return (
    <div className="p-8 bg-gray-50 min-h-screen">
      <h1 className="text-3xl font-bold mb-8 text-gray-900">ImagePreview Examples</h1>

      <div className="space-y-12">
        {/* Basic Usage */}
        <section className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-6 text-gray-800">Basic Usage</h2>
          <div className="flex gap-4">
            <ImagePreview
              src="https://images.unsplash.com/photo-1464454709131-ffd692591ee5?w=150&h=150&fit=crop"
              alt="Sample product 1"
            />
            <ImagePreview
              src="https://images.unsplash.com/photo-1488459716781-6818ecf27d4f?w=150&h=150&fit=crop"
              alt="Sample product 2"
            />
            <ImagePreview
              src="https://images.unsplash.com/photo-1464457194001-f9a7a3a69fb8?w=150&h=150&fit=crop"
              alt="Sample product 3"
            />
          </div>
        </section>

        {/* Different Sizes */}
        <section className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-6 text-gray-800">Different Sizes</h2>
          <div className="flex gap-4 flex-wrap items-end">
            <div>
              <p className="text-sm text-gray-600 mb-2">Small (100x100)</p>
              <ImagePreview
                src="https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=100&h=100&fit=crop"
                alt="Small thumbnail"
                width={100}
                height={100}
              />
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-2">Medium (150x150)</p>
              <ImagePreview
                src="https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=150&h=150&fit=crop"
                alt="Medium thumbnail"
                width={150}
                height={150}
              />
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-2">Large (200x200)</p>
              <ImagePreview
                src="https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=200&h=200&fit=crop"
                alt="Large thumbnail"
                width={200}
                height={200}
              />
            </div>
          </div>
        </section>

        {/* With Custom Styling */}
        <section className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-6 text-gray-800">Custom Styling</h2>
          <div className="flex gap-4 flex-wrap">
            <ImagePreview
              src="https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=150&h=150&fit=crop"
              alt="Rounded corners"
              className="rounded-full border-4 border-farm-green"
              width={150}
              height={150}
            />
            <ImagePreview
              src="https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=150&h=150&fit=crop"
              alt="Shadow styling"
              className="shadow-lg rounded-lg"
              width={150}
              height={150}
            />
            <ImagePreview
              src="https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=150&h=150&fit=crop"
              alt="Border styling"
              className="border-2 border-gray-300 rounded-lg"
              width={150}
              height={150}
            />
          </div>
        </section>

        {/* Error State - Invalid URLs */}
        <section className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-6 text-gray-800">Error State</h2>
          <p className="text-sm text-gray-600 mb-4">
            These images will fail to load and show the error placeholder:
          </p>
          <div className="flex gap-4 flex-wrap">
            <ImagePreview
              src="https://invalid-domain-12345.com/image.jpg"
              alt="Failed image 1"
            />
            <ImagePreview
              src="https://example.com/nonexistent.jpg"
              alt="Failed image 2"
            />
            <ImagePreview
              src="invalid://url"
              alt="Failed image 3"
            />
          </div>
        </section>

        {/* Custom Fallback */}
        <section className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-6 text-gray-800">Custom Fallback</h2>
          <p className="text-sm text-gray-600 mb-4">
            Custom fallback content when image fails to load:
          </p>
          <div className="flex gap-4">
            <ImagePreview
              src="https://invalid-domain-12345.com/image.jpg"
              alt="Custom fallback"
              fallback={
                <div className="flex flex-col items-center justify-center gap-2">
                  <AlertCircle size={32} className="text-orange-500" />
                  <p className="text-xs text-orange-600 font-semibold">Not Available</p>
                </div>
              }
            />
            <ImagePreview
              src="https://invalid.com/product.jpg"
              alt="Text fallback"
              fallback={
                <div className="flex items-center justify-center">
                  <span className="text-sm font-semibold text-gray-700">No Image</span>
                </div>
              }
            />
          </div>
        </section>

        {/* Lazy Loading Demo */}
        <section className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-6 text-gray-800">Lazy Loading (Scroll Down)</h2>
          <p className="text-sm text-gray-600 mb-4">
            Scroll down to see images load lazily when they enter the viewport:
          </p>
          <div className="space-y-8">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="border-t pt-4">
                <p className="text-sm text-gray-600 mb-2">Image {i + 1}</p>
                <ImagePreview
                  src={`https://images.unsplash.com/photo-1${1500000000000 + i}?w=150&h=150&fit=crop`}
                  alt={`Lazy loaded image ${i + 1}`}
                  width={150}
                  height={150}
                />
              </div>
            ))}
          </div>
        </section>

        {/* Grid Layout */}
        <section className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-6 text-gray-800">Grid Layout</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {[
              'https://images.unsplash.com/photo-1464454709131-ffd692591ee5?w=150&h=150&fit=crop',
              'https://images.unsplash.com/photo-1488459716781-6818ecf27d4f?w=150&h=150&fit=crop',
              'https://images.unsplash.com/photo-1464457194001-f9a7a3a69fb8?w=150&h=150&fit=crop',
              'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=150&h=150&fit=crop',
              'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=150&h=150&fit=crop',
              'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=150&h=150&fit=crop',
            ].map((src, i) => (
              <ImagePreview
                key={i}
                src={src}
                alt={`Grid item ${i + 1}`}
                className="rounded-lg border border-gray-200"
              />
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
