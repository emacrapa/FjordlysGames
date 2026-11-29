using UnityEngine;
using UnityEngine.SceneManagement;
using UnityEngine.Video;
#if ENABLE_INPUT_SYSTEM
using UnityEngine.InputSystem;
#endif

/// <summary>
/// Fjordlys Games boot splash. Put this on an empty GameObject in a scene called "Boot"
/// (first scene in Build Settings), assign fjordlys-splash.mp4 to the VideoPlayer, and you are done.
/// The scene needs one Camera (Clear Flags: Solid Color, black). Any key / click / gamepad button skips after skipAfter seconds.
/// </summary>
[RequireComponent(typeof(VideoPlayer))]
public class FjordlysBoot : MonoBehaviour
{
    [Tooltip("Scene to load afterwards. Leave empty to load the next scene in Build Settings.")]
    public string nextScene = "";
    [Tooltip("Seconds before the player is allowed to skip.")]
    public float skipAfter = 0.8f;

    VideoPlayer vp;
    float elapsed;
    bool leaving;

    void Awake()
    {
        vp = GetComponent<VideoPlayer>();
        vp.playOnAwake = false;
        vp.isLooping = false;
        vp.renderMode = VideoRenderMode.CameraNearPlane;
        vp.targetCamera = Camera.main;
        vp.aspectRatio = VideoAspectRatio.FitInside;
        vp.audioOutputMode = VideoAudioOutputMode.Direct;   // the sound is inside the mp4
        vp.loopPointReached += _ => Next();
    }

    void Start() { vp.Play(); }

    void Update()
    {
        elapsed += Time.unscaledDeltaTime;
        if (!leaving && elapsed > skipAfter && Pressed()) Next();
    }

    bool Pressed()
    {
#if ENABLE_INPUT_SYSTEM
        return (Keyboard.current != null && Keyboard.current.anyKey.wasPressedThisFrame)
            || (Mouse.current != null && Mouse.current.leftButton.wasPressedThisFrame)
            || (Gamepad.current != null && Gamepad.current.buttonSouth.wasPressedThisFrame);
#else
        return Input.anyKeyDown;
#endif
    }

    void Next()
    {
        if (leaving) return;
        leaving = true;
        if (!string.IsNullOrEmpty(nextScene)) SceneManager.LoadScene(nextScene);
        else SceneManager.LoadScene(SceneManager.GetActiveScene().buildIndex + 1);
    }
}
