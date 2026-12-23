import { apiAssetUrl } from "../../../config/api";

function ProjectEditMedia({
  form,
  photos,
  videos,
  photoReplacements,
  photoRemovals,
  videoRemovals,
  unavailablePhotoIndexes,
  addMedia,
  removeMedia,
  handlePhotoReplacement,
  clearPhotoReplacement,
  removeExistingPhoto,
  restoreExistingPhoto,
  removeExistingVideo,
  restoreExistingVideo,
  setUnavailablePhotoIndexes,
  mediaError
}) {
  return (
    <fieldset className="project-media-section project-edit-media">
      <legend>Project Photos &amp; Videos</legend>
      <label>
        Add photos
        <input
          type="file"
          accept=".jpg,.jpeg,.png,.webp"
          multiple
          onChange={(event) => addMedia(event, "photo")}
        />
      </label>
      {photos.length > 0 && (
        <>
          <strong>New photos to add</strong>
          <div className="project-media-grid">
            {photos.map(({ file, key, previewUrl }) => (
              <figure className="project-media-item" key={key}>
                <img src={previewUrl} alt={`Preview of ${file.name}`} />
                <figcaption>{file.name}</figcaption>
                <button
                  type="button"
                  className="project-media-remove"
                  aria-label={`Remove ${file.name}`}
                  onClick={() => removeMedia("photo", key)}
                >
                  Remove
                </button>
              </figure>
            ))}
          </div>
        </>
      )}
      {form.photos?.length > 0 ? (
        <div className="project-media-grid">
          {form.photos.map((url, index) => {
            const replacement = photoReplacements[index];
            const isRemoved = photoRemovals.has(index);
            return (
              <figure className="project-media-item" key={`${url}-${index}`}>
                {isRemoved ? (
                  <div className="project-edit-photo-unavailable">Marked for removal</div>
                ) : replacement ? (
                  <img src={replacement.previewUrl} alt={`Replacement project photo ${index + 1}`} />
                ) : unavailablePhotoIndexes.has(index) ? (
                  <div className="project-edit-photo-unavailable" aria-label="No image available" />
                ) : (
                  <img
                    src={apiAssetUrl(url)}
                    alt={`Project photo ${index + 1}`}
                    onError={() => setUnavailablePhotoIndexes((current) => new Set(current).add(index))}
                  />
                )}
                <figcaption>
                  {isRemoved
                    ? url.split("/").pop()
                    : replacement
                      ? replacement.file.name
                      : unavailablePhotoIndexes.has(index)
                        ? "No image available"
                        : url.split("/").pop()}
                </figcaption>
                {isRemoved ? (
                  <button type="button" className="project-media-restore" onClick={() => restoreExistingPhoto(index)}>
                    Undo remove
                  </button>
                ) : (
                  <>
                    <label className="project-edit-photo-change">
                      {replacement
                        ? "Choose a different image"
                        : unavailablePhotoIndexes.has(index) ? "Upload image" : "Change image"}
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp"
                        onChange={(event) => handlePhotoReplacement(index, event)}
                      />
                    </label>
                    {replacement && (
                      <button type="button" className="project-media-restore" onClick={() => clearPhotoReplacement(index)}>
                        Keep current image
                      </button>
                    )}
                    <button
                      type="button"
                      className="project-media-remove"
                      aria-label={`Remove project photo ${index + 1}`}
                      onClick={() => removeExistingPhoto(index)}
                    >
                      Remove photo
                    </button>
                  </>
                )}
              </figure>
            );
          })}
        </div>
      ) : (
        <p className="project-edit-media-empty">No project photos are available.</p>
      )}
      {form.videos?.length > 0 && (
        <>
          <strong>Current videos</strong>
          <div className="project-media-grid project-edit-media-videos">
            {form.videos.map((url, index) => {
              const isRemoved = videoRemovals.has(index);
              return (
                <figure className="project-media-item" key={`${url}-${index}`}>
                  {isRemoved ? (
                    <div className="project-edit-photo-unavailable">Marked for removal</div>
                  ) : (
                    <video
                      src={apiAssetUrl(url)}
                      controls
                      preload="metadata"
                      aria-label={`Current project video ${index + 1}`}
                    />
                  )}
                  <figcaption>{url.split("/").pop()}</figcaption>
                  {isRemoved ? (
                    <button type="button" className="project-media-restore" onClick={() => restoreExistingVideo(index)}>
                      Undo remove
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="project-media-remove"
                      aria-label={`Remove project video ${index + 1}`}
                      onClick={() => removeExistingVideo(index)}
                    >
                      Remove video
                    </button>
                  )}
                </figure>
              );
            })}
          </div>
        </>
      )}
      <label>
        Upload videos
        <input
          type="file"
          accept=".mp4,.webm,.mov"
          multiple
          onChange={(event) => addMedia(event, "video")}
        />
      </label>
      {videos.length > 0 && (
        <div className="project-media-grid project-video-grid">
          {videos.map(({ file, key, previewUrl }) => (
            <figure className="project-media-item" key={key}>
              <video src={previewUrl} controls aria-label={`Preview of ${file.name}`} />
              <figcaption>{file.name}</figcaption>
              <button
                type="button"
                className="project-media-remove"
                aria-label={`Remove ${file.name}`}
                onClick={() => removeMedia("video", key)}
              >
                Remove
              </button>
            </figure>
          ))}
        </div>
      )}
      {mediaError && <p className="project-form-error" role="alert">{mediaError}</p>}
    </fieldset>
  );
}

export default ProjectEditMedia;
