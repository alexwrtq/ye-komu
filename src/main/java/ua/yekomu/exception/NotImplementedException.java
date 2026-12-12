/**
 * OWNER: DEV 1 — Backend
 * TASK: BE-03
 * STATUS: READY
 * RESPONSIBILITIES: Signal unfinished work without misleading results.
 * DEPENDENCIES: ApiExceptionHandler.
 * ACCEPTANCE CRITERIA: Mapped explicitly to HTTP 501.
 */
package ua.yekomu.exception;

public class NotImplementedException extends RuntimeException {
    public NotImplementedException() {
        super("This operation is not implemented in the foundation");
    }
}
