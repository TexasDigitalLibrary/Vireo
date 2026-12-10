vireo.run(function($route, $rootScope, $location) {

    angular.element("body").fadeIn(1000);

    // Bootstrap 3 never updates aria-hidden on modals, and the @wvr/core modal
    // template hard-codes aria-hidden="true", so open dialogs are hidden from
    // screen readers. Expose a modal while it is shown and hide it again once it
    // has closed, however it was opened or dismissed. The events are namespaced
    // so the handlers are bound only once.
    angular.element(document)
        .off(".modalAccessibility")
        .on("show.bs.modal.modalAccessibility", ".modal", function () {
            this.removeAttribute("aria-hidden");
            this.setAttribute("aria-modal", "true");
        })
        .on("hidden.bs.modal.modalAccessibility", ".modal", function () {
            this.setAttribute("aria-hidden", "true");
            this.removeAttribute("aria-modal");
        });

    // Add runtime tasks here

});
