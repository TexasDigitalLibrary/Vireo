describe("run: modal accessibility", function () {
  var modal;

  beforeEach(function () {
    module("core");
    module("vireo");

    inject(function () {});

    modal = angular.element('<div class="modal fade" role="dialog" aria-hidden="true"></div>');
    angular.element("body").append(modal);
  });

  afterEach(function () {
    modal.remove();
  });

  it("exposes a modal to assistive technology when it is shown", function () {
    modal.trigger("show.bs.modal");

    expect(modal.attr("aria-hidden")).toBeUndefined();
    expect(modal.attr("aria-modal")).toEqual("true");
  });

  it("hides a modal from assistive technology once it has closed", function () {
    modal.trigger("show.bs.modal");
    modal.trigger("hidden.bs.modal");

    expect(modal.attr("aria-hidden")).toEqual("true");
    expect(modal.attr("aria-modal")).toBeUndefined();
  });

  it("does not change elements that are not modals", function () {
    var other = angular.element('<div aria-hidden="true"></div>');
    angular.element("body").append(other);

    other.trigger("show.bs.modal");

    expect(other.attr("aria-hidden")).toEqual("true");
    expect(other.attr("aria-modal")).toBeUndefined();
    other.remove();
  });

  it("works with the real Bootstrap modal plugin", function () {
    modal.removeClass("fade");
    modal.modal("show");

    expect(modal.attr("aria-hidden")).toBeUndefined();
    expect(modal.attr("aria-modal")).toEqual("true");

    modal.modal("hide");

    expect(modal.attr("aria-hidden")).toEqual("true");
    expect(modal.attr("aria-modal")).toBeUndefined();

    angular.element("div.modal-backdrop").remove();
    angular.element("body").removeClass("modal-open");
  });
});
